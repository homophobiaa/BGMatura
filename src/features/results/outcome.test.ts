import { describe, expect, it } from "vitest";

import type { AttemptQuestionView } from "@/features/attempts/attempt-view";
import { formatElapsed, matchesFilter, questionOutcome, resultsByTopic } from "./outcome";

const base = {
  question: { id: "00000000-0000-4000-8000-000000000001", type: "short-response" as const, prompt: "?" },
  passageIds: [], image: null, position: 0, revision: 1, savedAt: null,
  answer: { questionId: "00000000-0000-4000-8000-000000000001", type: "short-response" as const, text: "а" },
} satisfies AttemptQuestionView;

describe("question outcome", () => {
  it("keeps unanswered apart from wrong, and written work apart from scores", () => {
    expect(questionOutcome({ ...base, answer: null })).toBe("unanswered");
    expect(questionOutcome({ ...base, evaluation: { status: "scored", earnedPoints: 1, maximumPoints: 1 }, correct: true })).toBe("correct");
    expect(questionOutcome({ ...base, evaluation: { status: "scored", earnedPoints: 0.5, maximumPoints: 1 }, correct: false })).toBe("partial");
    expect(questionOutcome({ ...base, evaluation: { status: "scored", earnedPoints: 0, maximumPoints: 1 }, correct: false })).toBe("incorrect");
    expect(questionOutcome({ ...base, evaluation: { status: "self-review" } })).toBe("self-review");
    expect(questionOutcome({ ...base, evaluation: { status: "ungraded", reason: "not-auto-gradable" } })).toBe("ungraded");
  });

  it("filters mistakes, gaps and written work", () => {
    expect(matchesFilter("partial", "mistakes")).toBe(true);
    expect(matchesFilter("unanswered", "mistakes")).toBe(false);
    expect(matchesFilter("unanswered", "unanswered")).toBe(true);
    expect(matchesFilter("ungraded", "written")).toBe(true);
    expect(matchesFilter("correct", "all")).toBe(true);
  });
});

describe("results by topic", () => {
  const related = (id: string, work: string) => ({ topics: [{ id, title: `Тема ${id}`, lessons: [] }], works: [{ slug: work, title: work }], lessons: [] });
  const right = { evaluation: { status: "scored" as const, earnedPoints: 1, maximumPoints: 1 }, correct: true };
  const wrong = { evaluation: { status: "scored" as const, earnedPoints: 0, maximumPoints: 1 }, correct: false };

  it("puts the topic with most to learn first and links only the works behind its mistakes", () => {
    const topics = resultsByTopic([
      { ...base, ...right, related: related("а", "а1") },
      { ...base, ...wrong, related: related("б", "б1") },
      { ...base, answer: null, related: related("б", "б2") },
      { ...base, ...right, related: related("б", "б3") },
    ]);
    expect(topics.map(({ id, correct, total, works }) => [id, correct, total, works.map(({ slug }) => slug)])).toEqual([["б", 1, 3, ["б1", "б2"]], ["а", 1, 1, []]]);
  });

  it("leaves written work out: it has no verdict", () => {
    const question = { ...base.question, type: "extended-response" as const };
    expect(resultsByTopic([{ ...base, question, evaluation: { status: "self-review" }, related: related("а", "а1") }])).toEqual([]);
  });
});

describe("elapsed time", () => {
  const start = "2026-05-20T07:00:00.000Z";

  it("writes hours and minutes the way the exam timer reads", () => {
    expect(formatElapsed(start, "2026-05-20T07:12:20.000Z")).toBe("12 мин");
    expect(formatElapsed(start, "2026-05-20T08:00:00.000Z")).toBe("1 ч");
    expect(formatElapsed(start, "2026-05-20T09:35:00.000Z")).toBe("2 ч 35 мин");
  });

  it("shows at least a minute for a very short attempt", () => {
    expect(formatElapsed(start, "2026-05-20T07:00:05.000Z")).toBe("1 мин");
  });

  it("shows nothing when the span is missing or impossible", () => {
    expect(formatElapsed(start, null)).toBeNull();
    expect(formatElapsed(start, "2026-05-20T06:59:00.000Z")).toBeNull();
    expect(formatElapsed("not a date", "2026-05-20T07:10:00.000Z")).toBeNull();
  });
});
