// @vitest-environment jsdom
import "@/test-support/dom";

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { Passage } from "../passage";
import { QuestionBesidePassages } from "./passage-panel";

afterEach(cleanup);

const passage: Passage = { id: "x", title: "Тестов текст", attribution: "Тестов източник", image: { id: "i", width: 40, height: 20, alt: "Тестова диаграма", credit: "Тестов автор", licence: "CC0" }, content: { version: 1, blocks: [
  { type: "paragraph", content: [{ type: "text", text: "<b>Не е HTML</b>" }] },
  { type: "table", caption: "Тестова таблица", headers: ["", "Брой"], rows: [["Първи", "3"]] },
] } };
const questions = [{ passageIds: ["x"] }, { passageIds: ["x"] }, { passageIds: [] }];
const at = (index: number) => <QuestionBesidePassages questions={questions} index={index} passages={[passage]} nouns={{ one: "въпрос", many: "въпроси" }}><input aria-label="Отговор" /></QuestionBesidePassages>;

describe("QuestionBesidePassages", () => {
  it("names the questions that share the text and shows its table and source", () => {
    render(at(0));
    expect(screen.getByRole("region", { name: "Текст към въпроси 1–2" })).toBeTruthy();
    expect(screen.getByText("<b>Не е HTML</b>")).toBeTruthy();
    expect(screen.getByRole("table", { name: "Тестова таблица" })).toBeTruthy();
    expect(screen.getByRole("columnheader", { name: "Брой" })).toBeTruthy();
    expect(screen.getByRole("img", { name: "Тестова диаграма" }).getAttribute("width")).toBe("40");
    expect(screen.getByText("Изображение: Тестов автор · CC0")).toBeTruthy();
    expect(screen.getByText("Източник: Тестов източник")).toBeTruthy();
  });

  it("keeps a folded text folded and the question mounted between questions", () => {
    const { container, rerender } = render(at(0));
    const answer = screen.getByLabelText("Отговор");
    const details = container.querySelector("details");
    if (!details) throw new Error("The passage is missing");
    details.open = false;
    rerender(at(1));
    expect(container.querySelector("details")).toBe(details);
    expect(details.open).toBe(false);
    rerender(at(2));
    expect(container.querySelector("details")).toBeNull();
    expect(screen.getByLabelText("Отговор")).toBe(answer);
  });
});
