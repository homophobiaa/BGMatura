import { describe, expect, it } from "vitest";

import { nextUnanswered, placeParts } from "./exam-parts";

describe("the parts of an exam", () => {
  it("places every part after the one before it", () => {
    expect(placeParts([{ durationMinutes: 60, questionCount: 21 }, { durationMinutes: 60, questionCount: 19 }, { durationMinutes: 120, questionCount: 1 }], 41)
      .map(({ number, start }) => [number, start])).toEqual([[1, 0], [2, 21], [3, 40]]);
  });

  it("shows one part when the parts are unknown or do not match the tasks", () => {
    expect(placeParts([], 3)).toMatchObject([{ start: 0, questionCount: 3 }]);
    expect(placeParts([{ durationMinutes: 60, questionCount: 2 }], 3)).toMatchObject([{ start: 0, questionCount: 3 }]);
  });
});

describe("the next task without an answer", () => {
  it("looks ahead first, then from the start, and never offers the current task", () => {
    expect(nextUnanswered([false, true, false, false], 2)).toBe(3);
    expect(nextUnanswered([false, true, false, true], 2)).toBe(0);
    expect(nextUnanswered([true, true, false], 2)).toBeNull();
  });
});
