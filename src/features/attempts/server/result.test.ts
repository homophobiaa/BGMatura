import { describe, expect, it, vi } from "vitest";

import { attemptResultSchema, summarizeAttempt } from "./result";

vi.mock("server-only", () => ({}));

/** A captured exam question as the summary reads it: points are the exam's allocation, or null for written work. */
function question(answer: unknown, evaluation: unknown, correct: boolean | null, points: number | null) {
  return { answer, evaluation, correct, points: points === null ? null : { toNumber: () => points } };
}

const answered = { text: "отговор" };
const scored = (earnedPoints: number, maximumPoints: number) => ({ status: "scored", earnedPoints, maximumPoints });

describe("summarizeAttempt", () => {
  it("counts a mixed exam honestly and scores only the objective part", () => {
    const result = summarizeAttempt([
      question(answered, scored(1.5, 1.5), true, 1.5),
      question(answered, scored(0, 2.25), false, 2.25),
      question(null, null, null, 3),
      question(answered, { status: "ungraded", reason: "not-auto-gradable" }, null, 1),
      question(answered, { status: "self-review" }, null, null),
      question(null, null, null, null),
    ]);

    expect(result).toEqual({
      answered: 4, unanswered: 2, correct: 1, incorrect: 1, ungraded: 1, selfReview: 1,
      // The unanswered objective item counts towards the maximum as a zero; written and ungradable items do not.
      earnedPoints: 1.5, objectiveMaximumPoints: 6.75, scoringBasis: "objective-only",
    });
    expect(attemptResultSchema.parse(result)).toEqual(result);
  });

  it("adds decimal allocations without floating-point drift", () => {
    const result = summarizeAttempt([
      question(answered, scored(0.1, 0.1), true, 0.1),
      question(answered, scored(0.2, 0.2), true, 0.2),
    ]);
    expect(result.earnedPoints).toBe(0.3);
    expect(result.objectiveMaximumPoints).toBe(0.3);
  });

  it("does not invent a score for an exam that has only written work", () => {
    const result = summarizeAttempt([
      question(answered, { status: "self-review" }, null, null),
      question(null, null, null, null),
    ]);
    expect(result).toMatchObject({ answered: 1, unanswered: 1, selfReview: 1, earnedPoints: 0, objectiveMaximumPoints: 0 });
  });

  it("counts a scored answer with a zero allocation by its correctness, not its points", () => {
    expect(summarizeAttempt([question(answered, scored(0, 0), true, 0)]))
      .toMatchObject({ correct: 1, incorrect: 0, earnedPoints: 0, objectiveMaximumPoints: 0 });
  });

  it("refuses an answered question without a stored evaluation or objective correctness", () => {
    expect(() => summarizeAttempt([question(answered, null, null, 1)])).toThrow();
    expect(() => summarizeAttempt([question(answered, scored(1, 1), null, 1)])).toThrow("Missing objective correctness");
  });
});
