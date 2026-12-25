import "server-only";

import { randomInt } from "node:crypto";
import { z } from "zod";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { checkExamAvailability, examWithQuestions } from "@/features/exams/server/availability";
import { groupByPassages } from "@/features/passages/passage";
import { describeSelection, practiceSelectionSchema, practiceSizeLimit } from "@/features/practice/practice-selection";
import { captureQuestionSnapshots, readQuestionSnapshot } from "@/features/questions/server/question-snapshots";
import { publishedTopicIds } from "@/features/topics/server/visibility";
import { getDatabase } from "@/server/database";
import { AttemptError, parseAttemptInput } from "./errors";
import { accessLifetimeSeconds, createOwnerToken, databaseClock, ownerDigest, startTransaction, withOwnedAttempt, type AttemptAccess } from "./persistence";

const examStartSchema = z.strictObject({ examId: z.uuid() });

/**
 * Questions a practice may use: published, linked directly to one of these public topics, and not tied to
 * unpublished literature or an unpublished passage. The practice catalog counts the same set.
 */
export function practiceQuestionWhere(publicTopicIds: readonly string[]) {
  return {
    status: "PUBLISHED",
    topics: { some: { topicId: { in: [...publicTopicIds] } } },
    works: { none: { work: { OR: [{ status: "DRAFT" }, { author: { status: "DRAFT" } }] } } },
    passages: { none: { passage: { status: "DRAFT" } } },
  } satisfies Prisma.QuestionWhereInput;
}

type SelectedQuestion = { questionId: string; allocation?: number };

async function captureOrderedQuestions(transaction: Prisma.TransactionClient, questions: readonly SelectedQuestion[]) {
  const snapshots = await captureQuestionSnapshots(questions.map(({ questionId }) => questionId), transaction);
  return snapshots.map((snapshot, position): Prisma.AttemptQuestionCreateManyAttemptInput => {
    const { definition } = readQuestionSnapshot(snapshot);
    const allocation = questions[position]?.allocation;
    const points = definition.assessment.mode === "objective" ? allocation ?? definition.assessment.maximumPoints : null;
    return { questionId: snapshot.questionId, snapshotId: snapshot.id, position, points };
  });
}

interface PracticePlan {
  title: string;
  /** Set only when the practice covers exactly one topic. */
  topicId: string | null;
  questions: Prisma.QuestionWhereInput;
  size: number;
}

/** Starts a practice on any of the chosen topics or works, or on everything when none is chosen. */
export function startPractice(input: unknown, database: PrismaClient = getDatabase(), userId?: string) {
  const { size, ...selection } = parseAttemptInput(practiceSelectionSchema, input);
  const topicIds = [...new Set(selection.topicIds)];
  const workIds = [...new Set(selection.workIds)];
  return createPractice(database, userId, async (transaction, publicTopicIds) => {
    if (topicIds.some((id) => !publicTopicIds.has(id))) throw new AttemptError("not-found");
    const [topics, works] = await Promise.all([
      transaction.topic.findMany({ where: { id: { in: topicIds } }, select: { title: true } }),
      transaction.work.findMany({ where: { id: { in: workIds }, status: "PUBLISHED", author: { status: "PUBLISHED" } }, select: { title: true } }),
    ]);
    if (works.length !== workIds.length) throw new AttemptError("not-found");
    const [onlyTitle] = [...topics, ...works];
    const chosen = topicIds.length + workIds.length;
    const description = describeSelection(topics.map(({ title }) => title), works.map(({ title }) => title));
    return {
      title: chosen === 1 && onlyTitle ? onlyTitle.title : `${description.charAt(0).toUpperCase()}${description.slice(1)}`,
      topicId: chosen === 1 ? topicIds[0] ?? null : null,
      questions: chosen === 0 ? {} : { OR: [
        { topics: { some: { topicId: { in: topicIds } } } },
        { works: { some: { workId: { in: workIds } } } },
      ] },
      size,
    };
  });
}

/**
 * A new practice with only the questions answered wrongly in a finished one. The student must own that attempt.
 * It asks today's published questions, so one that was withdrawn since is left out.
 */
export async function retryPracticeMistakes(access: AttemptAccess, database: PrismaClient = getDatabase()) {
  const finished = await withOwnedAttempt(access, (_transaction, attempt) => {
    if (attempt.mode !== "PRACTICE" || attempt.state === "ACTIVE") throw new AttemptError("invalid");
    return Promise.resolve({
      title: attempt.title,
      topicId: attempt.topicId,
      mistakes: attempt.questions.filter(({ correct }) => correct === false).map(({ questionId }) => questionId),
    });
  }, database);
  return createPractice(database, access.userId, (_transaction, publicTopicIds) => {
    if (finished.topicId !== null && !publicTopicIds.has(finished.topicId)) throw new AttemptError("not-found");
    return Promise.resolve({
      title: finished.title, topicId: finished.topicId, questions: { id: { in: finished.mistakes } }, size: practiceSizeLimit,
    });
  });
}

/** A random part of the items, in their original order. Nothing is repeated. */
function randomPart<T>(items: readonly T[], size: number): T[] {
  const left = [...items.keys()];
  const picked = new Set<number>();
  while (picked.size < size && left.length > 0) {
    const [index] = left.splice(randomInt(left.length), 1);
    if (index !== undefined) picked.add(index);
  }
  return items.filter((_, index) => picked.has(index));
}

function createPractice(
  database: PrismaClient, userId: string | undefined,
  plan: (transaction: Prisma.TransactionClient, publicTopicIds: ReadonlySet<string>) => Promise<PracticePlan>,
) {
  const token = createOwnerToken();
  return startTransaction(database, async (transaction) => {
    const publicTopicIds = await publishedTopicIds(transaction);
    const { title, topicId, questions, size } = await plan(transaction, publicTopicIds);
    const available = await transaction.question.findMany({
      where: { AND: [practiceQuestionWhere([...publicTopicIds]), questions] },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: { id: true, passages: { orderBy: { position: "asc" }, select: { passageId: true } } },
    });
    if (available.length === 0) throw new AttemptError("no-questions");
    const captured = await captureOrderedQuestions(transaction, groupByPassages(randomPart(available, size).map(({ id, passages }) => ({
      questionId: id, passageIds: passages.map(({ passageId }) => passageId),
    }))));
    const startedAt = await databaseClock(transaction);
    const accessUntil = new Date(startedAt.getTime() + accessLifetimeSeconds * 1000);
    const attempt = await transaction.attempt.create({
      data: {
        mode: "PRACTICE", title, topicId, ownerDigest: ownerDigest(token), userId: userId ?? null,
        startedAt, accessUntil, questions: { createMany: { data: captured } },
      },
      select: { id: true, accessUntil: true },
    });
    return { ...attempt, token };
  });
}

export function startExam(input: unknown, database: PrismaClient = getDatabase(), userId?: string) {
  const { examId } = parseAttemptInput(examStartSchema, input);
  const token = createOwnerToken();
  return startTransaction(database, async (transaction) => {
    const exam = await transaction.exam.findUnique({ where: { id: examId, status: "PUBLISHED" }, include: examWithQuestions });
    if (!exam) throw new AttemptError("not-found");
    const { problems, totals } = checkExamAvailability(exam, await publishedTopicIds(transaction));
    if (!totals || Object.keys(problems).length) throw new AttemptError("not-found");
    const captured = await captureOrderedQuestions(transaction, exam.questions.map(({ questionId, points }) => ({
      questionId, allocation: points.toNumber(),
    })));
    const startedAt = await databaseClock(transaction);
    const accessUntil = new Date(startedAt.getTime() + accessLifetimeSeconds * 1000);
    const deadline = new Date(startedAt.getTime() + totals.durationMinutes * 60_000);
    const attempt = await transaction.attempt.create({
      data: {
        mode: "EXAM", title: exam.title, examId, configurationId: exam.configurationId,
        ownerDigest: ownerDigest(token), userId: userId ?? null, startedAt, deadline, accessUntil,
        questions: { createMany: { data: captured } },
      },
      select: { id: true, accessUntil: true },
    });
    return { ...attempt, token };
  });
}
