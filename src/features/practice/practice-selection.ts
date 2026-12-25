import { z } from "zod";

import { countPhrase } from "@/features/learning/catalog-text";

/** The most questions one practice can have: about as many as a whole matura. */
export const practiceSizeLimit = 40;
export const defaultPracticeSize = 10;
const offeredSizes = [5, 10, 20, practiceSizeLimit] as const;

/** What to practise: questions on any of these topics or works. Nothing chosen means everything. */
export const practiceSelectionSchema = z.strictObject({
  topicIds: z.array(z.uuid()).max(200).default([]),
  workIds: z.array(z.uuid()).max(200).default([]),
  size: z.number().int().min(1).max(practiceSizeLimit).default(defaultPracticeSize),
});
export type PracticeSelection = z.input<typeof practiceSelectionSchema>;

export interface PracticeCatalogTopic {
  id: string;
  title: string;
  slug: string;
  subject: "BULGARIAN_LANGUAGE" | "LITERATURE";
  questionCount: number;
}

export interface PracticeCatalogWork {
  id: string;
  title: string;
  author: string;
  questionCount: number;
}

/**
 * Everything that can be practised. `groups` counts the questions that share the same topics and works, so the
 * browser can say exactly how many different questions any choice has, without seeing the questions.
 */
export interface PracticeCatalog {
  topics: PracticeCatalogTopic[];
  works: PracticeCatalogWork[];
  groups: { topicIds: string[]; workIds: string[]; count: number }[];
}

/** Different questions in a choice. One that belongs to several chosen topics or works counts once. */
export function countAvailable(groups: PracticeCatalog["groups"], topicIds: ReadonlySet<string>, workIds: ReadonlySet<string>): number {
  const everything = topicIds.size === 0 && workIds.size === 0;
  return groups
    .filter((group) => everything || group.topicIds.some((id) => topicIds.has(id)) || group.workIds.some((id) => workIds.has(id)))
    .reduce((total, { count }) => total + count, 0);
}

/** The sizes offered for a choice. The last one is everything there is, up to the limit. */
export function sizeOptions(available: number): number[] {
  const largest = Math.min(available, practiceSizeLimit);
  return [...offeredSizes.filter((size) => size < largest), largest];
}

/** What a practice covers, after „по“ or as a short title: one name, or how many topics and works. */
export function describeSelection(topicTitles: readonly string[], workTitles: readonly string[]): string {
  const [onlyTitle] = [...topicTitles, ...workTitles];
  if (onlyTitle === undefined) return "всички теми";
  if (topicTitles.length + workTitles.length === 1) return `„${onlyTitle}“`;
  return [
    ...(topicTitles.length > 0 ? [countPhrase(topicTitles.length, "тема", "теми")] : []),
    ...(workTitles.length > 0 ? [countPhrase(workTitles.length, "произведение", "произведения")] : []),
  ].join(" и ");
}
