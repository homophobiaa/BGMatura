import { describe, expect, it } from "vitest";
import { groupByPassages, passageGroup, passagesOf, passageSchema, startsPassageGroup, type Passage } from "./passage";

const question = (id: string, ...passageIds: string[]) => ({ id, passageIds });
const ids = (questions: readonly { id: string }[]) => questions.map(({ id }) => id);
const passage = (id: string): Passage => ({ id, title: id, attribution: null, image: null, content: { version: 1, blocks: [] } });

describe("passage groups", () => {
  const questions = [question("a"), question("b", "x"), question("c", "x"), question("d", "x", "y"), question("e"), question("f")];

  it("covers consecutive questions with exactly the same passages", () => {
    expect(passageGroup(questions, 1)).toEqual({ first: 1, last: 2 });
    expect(passageGroup(questions, 2)).toEqual({ first: 1, last: 2 });
    expect(passageGroup(questions, 3)).toEqual({ first: 3, last: 3 });
  });

  it("never groups questions without a passage", () => {
    expect(passageGroup(questions, 4)).toEqual({ first: 4, last: 4 });
    expect(startsPassageGroup(questions[4], question("f"))).toBe(false);
  });

  it("shows the passages only at the first question of a group", () => {
    expect(startsPassageGroup(undefined, question("b", "x"))).toBe(true);
    expect(startsPassageGroup(question("b", "x"), question("c", "x"))).toBe(false);
    expect(startsPassageGroup(question("c", "x"), question("d", "x", "y"))).toBe(true);
  });

  it("brings questions on the same passages together and keeps every other order", () => {
    const mixed = [question("a", "x"), question("b"), question("c", "y"), question("d", "x"), question("e"), question("f", "y")];
    expect(ids(groupByPassages(mixed))).toEqual(["a", "d", "b", "c", "f", "e"]);
  });
});

describe("passages", () => {
  it("are returned in the question's reading order", () => {
    expect(ids(passagesOf(question("a", "y", "x"), [passage("x"), passage("y"), passage("z")]))).toEqual(["y", "x"]);
  });

  it("refuse raw HTML blocks and unknown fields", () => {
    expect(passageSchema.safeParse({ ...passage("x"), content: { version: 1, blocks: [{ type: "html", html: "<b>х</b>" }] } }).success).toBe(false);
    expect(passageSchema.safeParse({ ...passage("x"), correctOptionId: "a" }).success).toBe(false);
  });
});
