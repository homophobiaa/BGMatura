import { describe, expect, it } from "vitest";

import { countPhrase, groupByInitial, textExcerpt } from "./catalog-text";

describe("textExcerpt", () => {
  it("returns null for empty text and keeps short text whole", () => {
    expect(textExcerpt(null, 20)).toBeNull();
    expect(textExcerpt("   \n ", 20)).toBeNull();
    expect(textExcerpt("Кратък\n\nтекст", 20)).toBe("Кратък текст");
  });

  it("cuts long text at a word boundary and marks the cut", () => {
    expect(textExcerpt("Бай Ганьо пътува из Европа и се връща", 20)).toBe("Бай Ганьо пътува из…");
    expect(textExcerpt("д".repeat(30), 10)).toBe(`${"д".repeat(10)}…`);
  });
});

describe("countPhrase", () => {
  it("uses the singular only for one", () => {
    expect(countPhrase(1, "произведение", "произведения")).toBe("1 произведение");
    expect(countPhrase(0, "произведение", "произведения")).toBe("0 произведения");
    expect(countPhrase(12, "урок", "урока")).toBe("12 урока");
  });
});

describe("groupByInitial", () => {
  it("groups by the first letter in Bulgarian alphabetical order, skipping leading marks", () => {
    const names = ["Яворов", "Ботев", "[ДЕМО] Примерен автор", "Вазов", "Блага Димитрова", "„Елин Пелин“", "…"];
    expect(groupByInitial(names, (name) => name)).toEqual([
      { initial: "#", items: ["…"] },
      { initial: "Б", items: ["Ботев", "Блага Димитрова"] },
      { initial: "В", items: ["Вазов"] },
      { initial: "Д", items: ["[ДЕМО] Примерен автор"] },
      { initial: "Е", items: ["„Елин Пелин“"] },
      { initial: "Я", items: ["Яворов"] },
    ]);
  });
});
