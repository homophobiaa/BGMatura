import { describe, expect, it } from "vitest";

import { lessonNamesTopic, lessonsInReadingOrder } from "./lesson-order";

const topics = [
  { id: "a", parentId: null, title: "Правопис", slug: "a" },
  { id: "b", parentId: null, title: "Пунктуация", slug: "b" },
  { id: "a1", parentId: "a", title: "Членуване", slug: "a1" },
];
const lesson = (slug: string, topicId: string) => ({ slug, topicId, title: slug });

describe("the order of the lessons", () => {
  it("follows the topics, a topic's own lessons first", () => {
    const lessons = [lesson("third", "b"), lesson("second", "a1"), lesson("first", "a")];
    expect(lessonsInReadingOrder(topics, lessons).map(({ slug }) => slug)).toEqual(["first", "second", "third"]);
  });

  it("recognises a lesson that repeats its topic's name", () => {
    expect(lessonNamesTopic({ title: "Лексикални норми: пароними" }, { title: "Лексикални норми" })).toBe(true);
    expect(lessonNamesTopic({ title: "Запетая при обособени части, обръщения и вметнати думи" }, { title: "Запетая при обособени части и обръщения" })).toBe(true);
    expect(lessonNamesTopic({ title: "Бройна форма" }, { title: "Граматични норми" })).toBe(false);
  });
});
