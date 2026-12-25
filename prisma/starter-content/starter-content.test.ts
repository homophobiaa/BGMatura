import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { parseExamConfiguration } from "@/features/exams/server/configuration";
import { learningContentSchema } from "@/features/learning/content";
import { checkPublicationReadiness } from "@/features/questions/server/question-publication";
import { normalizeShortResponse } from "@/features/questions/server/normalize-short-response";

import { starterAuthors } from "./authors";
import { starterExamConfiguration, starterExams, starterExamSlots } from "./exams";
import { starterLessons } from "./lessons";
import { starterQuestions } from "./questions";
import { starterTopics } from "./topics";
import { starterQuestionId, starterQuestionType, type StarterQuestion } from "./types";
import { starterWorks } from "./works";

function duplicates(values: readonly string[]): string[] {
  return values.filter((value, index) => values.indexOf(value) !== index);
}

const questionsByNumber = new Map(starterQuestions.map((question) => [question.number, question]));
const topicKeys = new Set(starterTopics.map((topic) => `${topic.subject}:${topic.slug}`));
const workSlugs = new Set(starterWorks.map((work) => work.slug));

describe("starter authors and works", () => {
  it("uses unique slugs", () => {
    expect(duplicates(starterAuthors.map((author) => author.slug))).toEqual([]);
    expect(duplicates(starterWorks.map((work) => work.slug))).toEqual([]);
  });

  it("keeps years within the database range and lifespans in order", () => {
    for (const author of starterAuthors) {
      expect(author.birthYear, author.slug).toBeGreaterThanOrEqual(800);
      expect(author.deathYear, author.slug).toBeLessThanOrEqual(2100);
      expect(author.deathYear, author.slug).toBeGreaterThanOrEqual(author.birthYear);
      expect(author.context.trim(), author.slug).not.toBe("");
    }
    for (const work of starterWorks) {
      if (work.year === undefined) continue;
      expect(work.year, work.slug).toBeGreaterThanOrEqual(800);
      expect(work.year, work.slug).toBeLessThanOrEqual(2100);
    }
  });

  it("links every work to a known author and fills what publication requires", () => {
    const authorSlugs = new Set(starterAuthors.map((author) => author.slug));
    for (const work of starterWorks) {
      expect(authorSlugs.has(work.authorSlug), work.slug).toBe(true);
      expect(work.genre.trim(), work.slug).not.toBe("");
      expect(work.summary.trim(), work.slug).not.toBe("");
      for (const item of [...work.themes, ...work.characters, ...work.importantIdeas]) expect(item.trim(), work.slug).not.toBe("");
    }
  });

  it("places each work after its author's birth", () => {
    const authors = new Map(starterAuthors.map((author) => [author.slug, author]));
    for (const work of starterWorks) {
      const author = authors.get(work.authorSlug);
      if (work.year !== undefined && author) expect(work.year, work.slug).toBeGreaterThan(author.birthYear);
    }
  });
});

describe("starter topics and lessons", () => {
  it("uses unique slugs per subject and lists parents before children", () => {
    expect(duplicates(starterTopics.map((topic) => `${topic.subject}:${topic.slug}`))).toEqual([]);
    const seen = new Set<string>();
    for (const topic of starterTopics) {
      if (topic.parentSlug) expect(seen.has(`${topic.subject}:${topic.parentSlug}`), topic.slug).toBe(true);
      seen.add(`${topic.subject}:${topic.slug}`);
    }
  });

  it("gives every lesson valid, non-empty content under a language topic", () => {
    expect(duplicates(starterLessons.map((lesson) => lesson.slug))).toEqual([]);
    for (const lesson of starterLessons) {
      expect(topicKeys.has(`BULGARIAN_LANGUAGE:${lesson.topicSlug}`), lesson.slug).toBe(true);
      expect(learningContentSchema.safeParse(lesson.content).success, lesson.slug).toBe(true);
      expect(lesson.content.blocks.length, lesson.slug).toBeGreaterThan(0);
    }
  });
});

function readinessCandidate(question: StarterQuestion) {
  const options = question.kind === "multiple-choice"
    ? question.options.map((text, index) => ({ id: `option-${index}`, text }))
    : [];
  return {
    type: starterQuestionType(question),
    assessmentMode: question.kind === "written" ? "SELF_REVIEW" as const : "OBJECTIVE" as const,
    prompt: question.prompt,
    explanation: question.kind === "written" ? null : question.explanation,
    referenceGuidance: question.kind === "written" ? question.referenceGuidance : null,
    rubric: question.kind === "written" ? question.rubric : null,
    acceptedAnswers: question.kind === "short-response" ? question.acceptedAnswers : [],
    correctOptionId: question.kind === "multiple-choice" ? `option-${question.correctIndex}` : null,
    options,
    imageAlt: null, topicLinkCount: question.topicSlugs.length,
    provenance: { origin: "ORIGINAL" as const, attribution: null, editorName: "Чернова (AI)", reviewStatus: "REVIEWED" as const },
  };
}

describe("starter questions", () => {
  it("uses unique numbers that make valid question ids", () => {
    expect(duplicates(starterQuestions.map((question) => String(question.number)))).toEqual([]);
    for (const question of starterQuestions) {
      expect(starterQuestionId(question.number)).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/);
    }
  });

  it("marks a correct option that exists, among distinct options", () => {
    for (const question of starterQuestions) {
      if (question.kind !== "multiple-choice") continue;
      expect(question.options.length, `question ${question.number}`).toBeGreaterThanOrEqual(2);
      expect(question.options[question.correctIndex], `question ${question.number}`).toBeDefined();
    }
  });

  it("files questions under known topics and works", () => {
    for (const question of starterQuestions) {
      expect(question.topicSlugs.length, `question ${question.number}`).toBeGreaterThan(0);
      for (const slug of question.topicSlugs) expect(topicKeys.has(`${question.subject}:${slug}`), `question ${question.number}: ${slug}`).toBe(true);
      for (const slug of question.workSlugs ?? []) {
        expect(question.subject, `question ${question.number}`).toBe("LITERATURE");
        expect(workSlugs.has(slug), `question ${question.number}: ${slug}`).toBe(true);
      }
    }
  });

  it("meets every publication rule once reviewed", () => {
    for (const question of starterQuestions) {
      expect(checkPublicationReadiness(readinessCandidate(question)), `question ${question.number}`).toEqual([]);
    }
  });

  it("keeps accepted short answers distinct after normalization", () => {
    for (const question of starterQuestions) {
      if (question.kind !== "short-response") continue;
      const normalized = question.acceptedAnswers.map(normalizeShortResponse);
      expect(duplicates(normalized), `question ${question.number}`).toEqual([]);
    }
  });
});

describe("starter mock exams", () => {
  it("uses a valid conditional configuration worth 100 points over 240 minutes", () => {
    const { targetYear, session, version, verification, blueprint } = starterExamConfiguration;
    const parsed = parseExamConfiguration({ targetYear, session, version, verification, blueprint });
    expect(parsed.success).toBe(true);
    const slots = starterExamSlots();
    expect(slots).toHaveLength(41);
    expect(slots.reduce((sum, slot) => sum + slot.points, 0)).toBe(100);
    expect(starterExamConfiguration.blueprint.sections.reduce((sum, section) => sum + section.durationMinutes, 0)).toBe(240);
  });

  it("fills every blueprint slot with a question of the right type and points", () => {
    const slots = starterExamSlots();
    for (const exam of starterExams) {
      expect(exam.questionNumbers, exam.title).toHaveLength(slots.length);
      expect(duplicates(exam.questionNumbers.map(String)), exam.title).toEqual([]);
      exam.questionNumbers.forEach((number, position) => {
        const question = questionsByNumber.get(number);
        const slot = slots[position];
        expect(question, `${exam.title} position ${position}`).toBeDefined();
        if (!question || !slot) return;
        expect(starterQuestionType(question), `${exam.title} position ${position}`).toBe(slot.type);
        if (question.kind === "short-response") expect(question.maximumPoints, `${exam.title} position ${position}`).toBe(slot.points);
      });
    }
  });

  it("does not repeat a question across the two exams", () => {
    expect(duplicates(starterExams.flatMap((exam) => exam.questionNumbers.map(String)))).toEqual([]);
  });
});
