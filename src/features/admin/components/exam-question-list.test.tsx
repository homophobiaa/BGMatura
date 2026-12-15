// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import type { BlueprintSlot, ExamQuestionEntry, ExamQuestionSummary } from "../exam-draft";
import { ExamQuestionList } from "./exam-question-list";

afterEach(cleanup);

function summary(id: string, overrides: Partial<ExamQuestionSummary> = {}): ExamQuestionSummary {
  return { id, prompt: `Условие ${id}`, type: "MULTIPLE_CHOICE", assessmentMode: "OBJECTIVE", status: "PUBLISHED", topics: [], maximumPoints: 1, changedSinceExamSave: false, ...overrides };
}

const slots: BlueprintSlot[] = [
  { sectionIndex: 0, type: "MULTIPLE_CHOICE", points: 1 },
  { sectionIndex: 0, type: "EXTENDED_RESPONSE", points: 10 },
];

function Harness({ initial, errors = {} }: { initial: ExamQuestionEntry[]; errors?: Record<number, string[]> }) {
  const [entries, setEntries] = useState(initial);
  const [announcement, setAnnouncement] = useState("");
  return <>
    <ExamQuestionList entries={entries} slots={slots} disabled={false} errorsFor={(index) => errors[index] ?? []}
      onChange={(next, message) => { setEntries(next); setAnnouncement(message); }} />
    <p data-testid="announcement">{announcement}</p>
  </>;
}

const written = summary("b", { type: "EXTENDED_RESPONSE", assessmentMode: "SELF_REVIEW", maximumPoints: null, status: "DRAFT", changedSinceExamSave: true });

describe("ExamQuestionList", () => {
  it("reorders with the keyboard and keeps focus on the moved question", async () => {
    const user = userEvent.setup();
    render(<Harness initial={[{ question: written, points: "10" }, { question: summary("a"), points: "1" }]} />);
    expect(screen.getAllByText(/видът не съвпада/)).toHaveLength(2);

    screen.getByRole("button", { name: "Премести въпрос 2 нагоре" }).focus();
    await user.keyboard("{Enter}");

    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      expect.stringContaining("Условие a"), expect.stringContaining("Условие b"),
    ]);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Премести въпрос 1 надолу" }));
    expect(screen.getByTestId("announcement").textContent).toBe("Въпросът е преместен на позиция 1.");
    expect(screen.queryByText(/видът не съвпада/)).toBeNull();
  });

  it("labels written answers as allocation only and flags draft or changed bank questions", () => {
    render(<Harness initial={[{ question: written, points: "10" }]} />);
    expect(screen.getByText("Писмен отговор: точките са само разпределение. Системата не дава резултат за него.")).toBeTruthy();
    expect(screen.getByText(/Чернова в банката/)).toBeTruthy();
    expect(screen.getByText(/редактиран след последното запазване/)).toBeTruthy();
  });

  it("explains invalid points and server errors next to the question", async () => {
    const user = userEvent.setup();
    render(<Harness initial={[{ question: summary("a"), points: "1" }]} errors={{ 0: ["Използвай публикуван въпрос с публикувана тема."] }} />);
    const input = screen.getByLabelText("Точки за въпрос 1");
    await user.clear(input);
    await user.type(input, "-2");
    expect(screen.getByText("Точките не може да са отрицателни.")).toBeTruthy();
    expect(screen.getByText("Използвай публикуван въпрос с публикувана тема.")).toBeTruthy();
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByText(/точките не съвпадат/)).toBeTruthy();
  });

  it("removes a question and moves focus to its neighbour", async () => {
    const user = userEvent.setup();
    render(<Harness initial={["a", "c", "d"].map((id) => ({ question: summary(id), points: "1" }))} />);
    await user.click(screen.getByRole("button", { name: "Премахни въпрос 1" }));
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([expect.stringContaining("Условие c"), expect.stringContaining("Условие d")]);
    expect(screen.getByTestId("announcement").textContent).toBe("Въпрос 1 е премахнат от матурата.");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Премести въпрос 1 надолу" }));
  });
});
