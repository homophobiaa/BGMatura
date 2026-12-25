import "server-only";

import { randomInt } from "node:crypto";
import { z } from "zod";

import type { Prisma } from "@/generated/prisma/client";
import { practiceQuestionWhere } from "@/features/attempts/server/start";
import { gradeMultipleChoice } from "@/features/questions/server/grade-multiple-choice";
import { toQuestionDefinition } from "@/features/questions/server/question-definitions";
import type { MultipleChoiceQuestion } from "@/features/questions/types";
import { publishedTopicIds } from "@/features/topics/server/visibility";
import { getDatabase } from "@/server/database";

import type { TrialVerdict } from "../check-trial-answer";

type TrialDatabase = Pick<Prisma.TransactionClient, "question" | "topic">;

/** How many neighbouring questions are read to find a short one. */
const candidateCount = 12;
/** A question for the home page is read in passing, so it should be about two lines long. */
const shortPromptLength = 140;

/** Published questions with choices that stand on their own, without a text or a picture. */
async function trialQuestionWhere(database: TrialDatabase) {
  return {
    AND: [practiceQuestionWhere([...await publishedTopicIds(database)])],
    type: "MULTIPLE_CHOICE", passages: { none: {} }, imageId: null,
  } satisfies Prisma.QuestionWhereInput;
}

/** A random short question, without its answer. Null when nothing suitable is published. */
export async function findTrialQuestion(database: TrialDatabase = getDatabase()): Promise<MultipleChoiceQuestion | null> {
  const where = await trialQuestionWhere(database);
  const count = await database.question.count({ where });
  const candidates = await database.question.findMany({
    where, orderBy: { id: "asc" }, skip: randomInt(Math.max(0, count - candidateCount) + 1), take: candidateCount,
    select: { id: true, prompt: true, options: { orderBy: { position: "asc" }, select: { id: true, text: true } } },
  });
  const short = candidates.filter(({ prompt }) => prompt.length <= shortPromptLength);
  const chosen = short[randomInt(Math.max(1, short.length))] ?? candidates[0];
  return chosen ? { id: chosen.id, type: "multiple-choice", prompt: chosen.prompt, options: chosen.options } : null;
}

const trialAnswerSchema = z.strictObject({ questionId: z.uuid(), selectedOptionId: z.uuid() });

/** Grades one answer with the grader that practice and exams use. Null for anything that is not a trial question. */
export async function gradeTrialAnswer(input: unknown, database: TrialDatabase = getDatabase()): Promise<TrialVerdict | null> {
  const parsed = trialAnswerSchema.safeParse(input);
  if (!parsed.success) return null;
  const { questionId, selectedOptionId } = parsed.data;
  const record = await database.question.findFirst({ where: { ...await trialQuestionWhere(database), id: questionId }, include: { options: true } });
  if (!record?.options.some(({ id }) => id === selectedOptionId)) return null;
  const definition = toQuestionDefinition(record);
  if (definition.type !== "multiple-choice") return null;
  // One point, so that a question worth nothing still tells right from wrong.
  const evaluation = gradeMultipleChoice({ ...definition, assessment: { ...definition.assessment, maximumPoints: 1 } }, { questionId, type: "multiple-choice", selectedOptionId });
  return {
    correct: evaluation.status === "scored" && evaluation.earnedPoints === 1,
    correctOptionId: definition.assessment.correctOptionId,
    explanation: definition.assessment.explanation,
  };
}
