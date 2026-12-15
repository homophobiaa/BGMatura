import { describe, expect, it } from "vitest";

import type { AttemptQuestionView } from "@/features/attempts/attempt-view";
import { matchesFilter, questionOutcome } from "./outcome";

const base = {
  question: { id: "00000000-0000-4000-8000-000000000001", type: "short-response" as const, prompt: "?" },
  position: 0, revision: 1, savedAt: null,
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
