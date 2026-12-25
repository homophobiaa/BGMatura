import { z } from "zod";
import { contentImageSchema } from "@/features/images/image";
import { learningContentSchema } from "@/features/learning/content";

/**
 * A reading text as a student sees it. It carries nothing about answers, reviews or private
 * sources, so it may be sent to the browser at any point of an attempt.
 */
export const passageSchema = z.strictObject({
  id: z.string(),
  title: z.string(),
  content: learningContentSchema,
  /** Public credit of the source; null when there is nothing to credit. */
  attribution: z.string().nullable(),
  image: contentImageSchema.nullable(),
});

export type Passage = z.infer<typeof passageSchema>;

type WithPassages = { readonly passageIds: readonly string[] };

function samePassages(first: WithPassages | undefined, second: WithPassages | undefined): boolean {
  return first !== undefined && second !== undefined && first.passageIds.length > 0 && first.passageIds.join() === second.passageIds.join();
}

/** The first and last index of the consecutive questions that share this question's passages. */
export function passageGroup(questions: readonly WithPassages[], index: number): { first: number; last: number } {
  let first = index;
  let last = index;
  while (samePassages(questions[first - 1], questions[index])) first--;
  while (samePassages(questions[last + 1], questions[index])) last++;
  return { first, last };
}

/** Whether a list should show this question's passages, or a question right before it already has. */
export function startsPassageGroup(previous: WithPassages | undefined, current: WithPassages): boolean {
  return current.passageIds.length > 0 && !samePassages(previous, current);
}

/** The passages of one question, in reading order. */
export function passagesOf(question: WithPassages, passages: readonly Passage[]): Passage[] {
  return question.passageIds.flatMap((id) => passages.find((passage) => passage.id === id) ?? []);
}

/**
 * Moves questions on the same passages next to the first of them, so a student reads each text
 * once. Everything else keeps its order.
 */
export function groupByPassages<Question extends WithPassages>(questions: readonly Question[]): Question[] {
  const groups = new Map<string, Question[]>();
  questions.forEach((question, index) => {
    const key = question.passageIds.length > 0 ? question.passageIds.join() : `question-${index}`;
    const group = groups.get(key);
    if (group) group.push(question);
    else groups.set(key, [question]);
  });
  return [...groups.values()].flat();
}
