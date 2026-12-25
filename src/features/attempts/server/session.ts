import "server-only";

import { z } from "zod";
import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import { blueprintParts, parseExamConfiguration } from "@/features/exams/server/configuration";
import { evaluationSchema, type Evaluation } from "@/features/questions/evaluation";
import { toPublicQuestion } from "@/features/questions/server/public-questions";
import { toQuestionImage } from "@/features/images/image";
import type { Passage } from "@/features/passages/passage";
import { readQuestionSnapshot } from "@/features/questions/server/question-snapshots";
import { answerSchema, evaluateAnswer, questionFeedback, sameAnswer, validateAnswer } from "./answers";
import { hasExpired, remainingSeconds } from "./deadline";
import { AttemptError, parseAttemptInput } from "./errors";
import { withOwnedAttempt, type AttemptAccess, type CapturedAttempt, type CapturedQuestion } from "./persistence";
import { findRelatedStudy, type RelatedStudy } from "./related-study";
import { attemptResultSchema, summarizeAttempt } from "./result";

const positionSchema = z.number().int().nonnegative().max(2147483647);
const saveSchema = z.strictObject({ answer: answerSchema, expectedRevision: positionSchema });
const navigationSchema = z.strictObject({ position: positionSchema, expectedPosition: positionSchema });

function projectQuestion(question: CapturedQuestion, showFeedback: boolean, revealUnanswered: boolean, related?: RelatedStudy) {
  const { definition, passages, image } = readQuestionSnapshot(question.snapshot);
  const disclosed = showFeedback && (question.answer !== null || revealUnanswered);
  return {
    question: toPublicQuestion(definition),
    passageIds: passages.map(({ id }) => id),
    image: image && toQuestionImage(image, disclosed),
    position: question.position,
    answer: question.answer === null ? null : answerSchema.parse(question.answer),
    revision: question.revision,
    savedAt: question.savedAt,
    ...(disclosed ? {
      evaluation: question.evaluation === null ? null : evaluationSchema.parse(question.evaluation),
      correct: question.correct,
      feedback: questionFeedback(definition),
    } : {}),
    ...(related ? { related } : {}),
  };
}

/**
 * Every text the attempt's questions refer to, once each: up to eight questions share one long text.
 * All snapshots of an attempt are captured in one transaction, so a passage has the same content in each.
 */
function projectPassages(attempt: CapturedAttempt): Passage[] {
  const passages = new Map<string, Passage>();
  for (const { snapshot } of attempt.questions) {
    for (const passage of readQuestionSnapshot(snapshot).passages) passages.set(passage.id, passage);
  }
  return [...passages.values()];
}

/** Which exam format the attempt follows, with its parts. The rest of the blueprint is for editors. */
function projectConfiguration(configuration: CapturedAttempt["configuration"]) {
  if (configuration === null) return null;
  const { targetYear, session, version, verification } = configuration;
  const parsed = parseExamConfiguration(configuration);
  return { targetYear, session, version, verification, parts: parsed.success ? blueprintParts(parsed.data.blueprint) : [] };
}

function projectAttempt(attempt: CapturedAttempt, now: Date, related: Readonly<Record<string, RelatedStudy>> = {}) {
  const final = attempt.state !== "ACTIVE";
  return {
    id: attempt.id,
    examId: attempt.examId,
    topicId: attempt.topicId,
    title: attempt.title,
    mode: attempt.mode,
    state: attempt.state,
    startedAt: attempt.startedAt,
    deadline: attempt.deadline,
    completedAt: attempt.completedAt,
    serverNow: now,
    remainingSeconds: final && attempt.deadline !== null ? 0 : remainingSeconds(attempt.deadline, now),
    position: attempt.position,
    configuration: projectConfiguration(attempt.configuration),
    passages: projectPassages(attempt),
    questions: attempt.questions.map((question) =>
      projectQuestion(question, attempt.mode === "PRACTICE" || final, final && attempt.mode === "EXAM", final ? related[question.questionId] : undefined)),
    result: attempt.result === null ? null : attemptResultSchema.parse(attempt.result),
  };
}

function requireActive(attempt: CapturedAttempt, now: Date) {
  if (attempt.state !== "ACTIVE" || hasExpired(attempt.deadline, now)) throw new AttemptError("closed");
}

export function saveAttemptAnswer(access: AttemptAccess, input: unknown, database?: PrismaClient) {
  return withOwnedAttempt(access, async (transaction, attempt, now) => {
    requireActive(attempt, now);
    const { answer: incoming, expectedRevision } = parseAttemptInput(saveSchema, input);
    const question = attempt.questions.find(({ questionId }) => questionId === incoming.questionId);
    if (!question) throw new AttemptError("invalid");
    const { definition } = readQuestionSnapshot(question.snapshot);
    const answer = validateAnswer(definition, incoming);
    const previous = question.answer === null ? null : answerSchema.parse(question.answer);
    const practice = attempt.mode === "PRACTICE";
    if (practice && !answer) throw new AttemptError("invalid");

    // A repeated request after a lost response may acknowledge the same saved value,
    // even if its revision is stale. It can never overwrite a different value.
    if (expectedRevision <= question.revision && sameAnswer(previous, answer)) {
      return projectQuestion(question, practice, false);
    }
    if (expectedRevision !== question.revision || (practice && previous !== null)) throw new AttemptError("conflict");

    const evaluation = practice && answer ? evaluateAnswer(definition, answer, question.points?.toNumber() ?? null) : null;
    const updated = await transaction.attemptQuestion.update({
      where: { attemptId_questionId: { attemptId: attempt.id, questionId: question.questionId } },
      data: {
        answer: answer ?? Prisma.DbNull,
        evaluation: evaluation?.evaluation ?? Prisma.DbNull,
        correct: evaluation?.correct ?? null,
        savedAt: now,
        revision: { increment: 1 },
      },
      include: { snapshot: true },
    });
    return projectQuestion(updated, practice, false);
  }, database);
}

export function saveAttemptPosition(access: AttemptAccess, input: unknown, database?: PrismaClient) {
  return withOwnedAttempt(access, async (transaction, attempt, now) => {
    requireActive(attempt, now);
    const { position, expectedPosition } = parseAttemptInput(navigationSchema, input);
    if (position >= attempt.questions.length) throw new AttemptError("invalid");
    if (position === attempt.position) return { position };
    if (expectedPosition !== attempt.position) throw new AttemptError("conflict");
    await transaction.attempt.update({ where: { id: attempt.id }, data: { position } });
    return { position };
  }, database);
}

async function finalizeLocked(transaction: Prisma.TransactionClient, attempt: CapturedAttempt, now: Date) {
  if (attempt.state !== "ACTIVE") return attempt;
  const expired = hasExpired(attempt.deadline, now);
  const evaluations: { questionId: string; evaluation: Evaluation; correct: boolean | null }[] = [];
  const questions = attempt.questions.map((question) => {
    if (attempt.mode !== "EXAM" || question.answer === null) return question;
    const { definition } = readQuestionSnapshot(question.snapshot);
    const outcome = evaluateAnswer(definition, answerSchema.parse(question.answer), question.points?.toNumber() ?? null);
    evaluations.push({ questionId: question.questionId, ...outcome });
    return { ...question, ...outcome };
  });
  if (evaluations.length) {
    await transaction.$executeRaw`
      UPDATE "AttemptQuestion" AS question
      SET "evaluation" = grade."evaluation", "correct" = grade."correct"
      FROM jsonb_to_recordset(${JSON.stringify(evaluations)}::jsonb)
          AS grade("questionId" uuid, "evaluation" jsonb, "correct" boolean)
      WHERE question."attemptId" = ${attempt.id}::uuid AND question."questionId" = grade."questionId"
    `;
  }
  const result = summarizeAttempt(questions);
  const updated = await transaction.attempt.update({
    where: { id: attempt.id },
    data: { state: expired ? "EXPIRED" : "SUBMITTED", completedAt: expired ? attempt.deadline : now, result },
  });
  return { ...updated, questions, configuration: attempt.configuration };
}

/** Links for further study are added only once an attempt is finished, when its review is shown. */
async function relatedFor(transaction: Prisma.TransactionClient, attempt: CapturedAttempt) {
  return attempt.state === "ACTIVE" ? {} : findRelatedStudy(transaction, attempt.questions.map(({ questionId }) => questionId));
}

export function readAttempt(access: AttemptAccess, database?: PrismaClient) {
  return withOwnedAttempt(access, async (transaction, attempt, now) => {
    const current = hasExpired(attempt.deadline, now) ? await finalizeLocked(transaction, attempt, now) : attempt;
    return projectAttempt(current, now, await relatedFor(transaction, current));
  }, database);
}

export function finishAttempt(access: AttemptAccess, database?: PrismaClient) {
  return withOwnedAttempt(access, async (transaction, attempt, now) => {
    const finished = await finalizeLocked(transaction, attempt, now);
    return projectAttempt(finished, now, await relatedFor(transaction, finished));
  }, database);
}

/**
 * Links the attempt to a signed-in student. The caller must hold the attempt's own token, so only the browser that
 * started it can claim it. Claiming is idempotent for the same student. An attempt already linked to another account
 * is reported as not found, which tells the second account nothing about the first. The token keeps working.
 */
export function claimAttempt(access: AttemptAccess, userId: string, database?: PrismaClient) {
  return withOwnedAttempt(access, async (transaction, attempt) => {
    if (attempt.userId !== null && attempt.userId !== userId) throw new AttemptError("not-found");
    if (attempt.userId === null) await transaction.attempt.update({ where: { id: attempt.id }, data: { userId } });
    return { id: attempt.id, claimed: true as const };
  }, database);
}
