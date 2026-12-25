import { z } from "zod";

import { questionImageSchema } from "@/features/images/image";
import { passageSchema } from "@/features/passages/passage";
import { evaluationSchema } from "@/features/questions/evaluation";

/**
 * What the browser receives from `GET /api/attempts/{id}` and the finish operation. The server decides
 * what is visible (an active exam carries no feedback or keys); this schema only checks the promised shape.
 */
const publicQuestionSchema = z.discriminatedUnion("type", [
  z.object({ id: z.uuid(), type: z.literal("multiple-choice"), prompt: z.string(), options: z.array(z.object({ id: z.uuid(), text: z.string() })) }),
  z.object({ id: z.uuid(), type: z.literal("short-response"), prompt: z.string() }),
  z.object({ id: z.uuid(), type: z.literal("extended-response"), prompt: z.string() }),
  z.object({ id: z.uuid(), type: z.literal("argumentative-writing"), prompt: z.string() }),
]);

const submittedAnswerSchema = z.discriminatedUnion("type", [
  z.object({ questionId: z.uuid(), type: z.literal("multiple-choice"), selectedOptionId: z.uuid().nullable() }),
  z.object({ questionId: z.uuid(), type: z.literal("short-response"), text: z.string() }),
  z.object({ questionId: z.uuid(), type: z.literal("extended-response"), text: z.string() }),
  z.object({ questionId: z.uuid(), type: z.literal("argumentative-writing"), text: z.string() }),
]);

const feedbackSchema = z.union([
  z.object({ explanation: z.string(), correctOptionId: z.uuid().optional(), acceptedAnswers: z.array(z.string()).optional() }),
  z.object({
    referenceGuidance: z.string(),
    rubric: z.array(z.object({ id: z.string(), description: z.string(), indicativePoints: z.number().optional() })),
  }),
]);

export const attemptQuestionViewSchema = z.object({
  question: publicQuestionSchema,
  /** Which of the attempt's `passages` the question refers to, in reading order. */
  passageIds: z.array(z.string()),
  /** Its credit is present only together with the feedback. */
  image: questionImageSchema.nullable(),
  position: z.number().int().nonnegative(),
  answer: submittedAnswerSchema.nullable(),
  revision: z.number().int().nonnegative(),
  savedAt: z.string().nullable(),
  evaluation: evaluationSchema.nullable().optional(),
  correct: z.boolean().nullable().optional(),
  feedback: feedbackSchema.optional(),
  /** Present once the attempt is finished: published pages to study next. */
  related: z.object({
    topics: z.array(z.object({ id: z.uuid(), title: z.string(), lessons: z.array(z.object({ slug: z.string(), title: z.string() })) })),
    works: z.array(z.object({ slug: z.string(), title: z.string() })),
    lessons: z.array(z.object({ slug: z.string(), title: z.string() })),
  }).optional(),
});

export const attemptResultViewSchema = z.object({
  answered: z.number(), unanswered: z.number(), correct: z.number(), incorrect: z.number(),
  ungraded: z.number(), selfReview: z.number(), earnedPoints: z.number(), objectiveMaximumPoints: z.number(),
});

export const attemptViewSchema = z.object({
  id: z.uuid(),
  examId: z.uuid().nullable().optional(),
  topicId: z.uuid().nullable().optional(),
  title: z.string(),
  mode: z.enum(["PRACTICE", "EXAM"]),
  state: z.enum(["ACTIVE", "SUBMITTED", "EXPIRED"]),
  startedAt: z.string(),
  deadline: z.string().nullable(),
  completedAt: z.string().nullable(),
  serverNow: z.string(),
  position: z.number().int().nonnegative(),
  configuration: z.object({
    targetYear: z.number(), session: z.string(), version: z.number(), verification: z.string(),
    parts: z.array(z.object({ durationMinutes: z.number(), questionCount: z.number() })),
  }).nullable(),
  passages: z.array(passageSchema),
  questions: z.array(attemptQuestionViewSchema),
  result: attemptResultViewSchema.nullable(),
});

export type AttemptView = z.infer<typeof attemptViewSchema>;
export type AttemptQuestionView = z.infer<typeof attemptQuestionViewSchema>;
export type AttemptResultView = z.infer<typeof attemptResultViewSchema>;
export type QuestionFeedbackView = z.infer<typeof feedbackSchema>;
