import { describe, expect, it } from "vitest";

import { countAvailable, describeSelection, sizeOptions } from "./practice-selection";

const groups = [
  { topicIds: ["a"], workIds: ["w"], count: 4 },
  { topicIds: ["a", "b"], workIds: [], count: 3 },
  { topicIds: ["b"], workIds: [], count: 2 },
];
const count = (topics: string[], works: string[] = []) => countAvailable(groups, new Set(topics), new Set(works));

describe("choosing a practice", () => {
  it("counts a question of several chosen topics or works once", () => {
    expect(count(["a"])).toBe(7);
    expect(count(["a", "b"])).toBe(9);
    expect(count(["b"], ["w"])).toBe(9);
    expect(count(["a"], ["w"])).toBe(7);
  });

  it("takes everything when nothing is chosen", () => {
    expect(count([])).toBe(9);
  });

  it("offers sizes up to what there is, and never more than the limit", () => {
    expect(sizeOptions(3)).toEqual([3]);
    expect(sizeOptions(10)).toEqual([5, 10]);
    expect(sizeOptions(14)).toEqual([5, 10, 14]);
    expect(sizeOptions(500)).toEqual([5, 10, 20, 40]);
  });

  it("names a single choice and counts several", () => {
    expect(describeSelection([], [])).toBe("всички теми");
    expect(describeSelection(["Любовта"], [])).toBe("„Любовта“");
    expect(describeSelection(["А", "Б"], ["В"])).toBe("2 теми и 1 произведение");
  });
});
