/**
 * Shapes of the starter study content. The data files hold plain values in these shapes;
 * `seed.ts` turns them into database records. Authors, works, topics, and lessons are
 * identified by slug; questions and exams carry fixed identifiers because they have no slug.
 */
import type { LearningContent } from "../../src/features/learning/content.ts";

export type StarterSubject = "BULGARIAN_LANGUAGE" | "LITERATURE";

export interface StarterAuthor {
  readonly slug: string;
  readonly name: string;
  readonly context: string;
  /** Only well-documented years; leave a year out rather than guess it. */
  readonly birthYear: number;
  readonly deathYear: number;
}

export interface StarterWork {
  readonly slug: string;
  readonly authorSlug: string;
  readonly title: string;
  readonly genre: string;
  /** Only when the year of first publication is well documented and undisputed. */
  readonly year?: number;
  readonly summary: string;
  readonly themes: readonly string[];
  /** Empty for lyric poems, where "characters" does not apply. */
  readonly characters: readonly string[];
  readonly importantIdeas: readonly string[];
  readonly interpretation: string;
}

export interface StarterTopic {
  readonly slug: string;
  readonly subject: StarterSubject;
  readonly title: string;
  readonly position: number;
  /** Slug of the parent topic in the same subject. */
  readonly parentSlug?: string;
}

export interface StarterLesson {
  readonly slug: string;
  readonly title: string;
  /** Lessons are Bulgarian-language material only (a database constraint). */
  readonly topicSlug: string;
  readonly content: LearningContent;
}

interface StarterQuestionBase {
  /** A small stable number; `starterQuestionId` turns it into the question's UUID. */
  readonly number: number;
  readonly subject: StarterSubject;
  readonly prompt: string;
  /** Slugs of topics in the question's subject. At least one. */
  readonly topicSlugs: readonly string[];
  /** Slugs of works the question is about (literature only). */
  readonly workSlugs?: readonly string[];
}

export interface StarterMultipleChoice extends StarterQuestionBase {
  readonly kind: "multiple-choice";
  readonly options: readonly string[];
  /** Zero-based index into `options`. */
  readonly correctIndex: number;
  readonly explanation: string;
}

export interface StarterShortResponse extends StarterQuestionBase {
  readonly kind: "short-response";
  readonly acceptedAnswers: readonly string[];
  readonly maximumPoints: number;
  readonly explanation: string;
}

export interface StarterWrittenTask extends StarterQuestionBase {
  readonly kind: "written";
  readonly type: "EXTENDED_RESPONSE" | "ARGUMENTATIVE_WRITING";
  readonly referenceGuidance: string;
  readonly rubric: readonly { readonly id: string; readonly description: string; readonly indicativePoints?: number }[];
}

export type StarterQuestion = StarterMultipleChoice | StarterShortResponse | StarterWrittenTask;

export type StarterQuestionType = "MULTIPLE_CHOICE" | "SHORT_RESPONSE" | "EXTENDED_RESPONSE" | "ARGUMENTATIVE_WRITING";

// A type alias rather than an interface, so the blueprint is assignable to Prisma's JSON input.
export type StarterBlueprintTask = {
  readonly type: StarterQuestionType;
  readonly count: number;
  readonly points: number;
};

export interface StarterExam {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  /** Question numbers in exam order; each must fit the blueprint slot at its position. */
  readonly questionNumbers: readonly number[];
}

/** Question UUIDs share a recognisable prefix so starter questions are easy to find. */
export function starterQuestionId(number: number): string {
  return `5e1ec7ed-0000-4000-8000-${number.toString().padStart(12, "0")}`;
}

export function starterQuestionType(question: StarterQuestion): StarterQuestionType {
  if (question.kind === "multiple-choice") return "MULTIPLE_CHOICE";
  if (question.kind === "short-response") return "SHORT_RESPONSE";
  return question.type;
}
