// @vitest-environment jsdom
import "@/test-support/dom";

import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { LessonChoice } from "./lesson-choice";

it("says why the right answer is right, and lets a wrong one be tried again", () => {
  render(<LessonChoice choice={{ type: "choice", question: "Дойде … ученик.", options: ["новия", "новият"], correct: 1, explanation: "Подлог е." }} />);
  expect(screen.getByRole("status").textContent).toBe("");
  fireEvent.click(screen.getByRole("button", { name: "новия" }));
  expect(screen.getByRole("status").textContent).toContain("Не съвсем.");
  expect(screen.getByRole("status").textContent).not.toContain("Подлог е.");
  fireEvent.click(screen.getByRole("button", { name: "новият" }));
  expect(screen.getByRole("status").textContent).toContain("Да! Подлог е.");
  expect(screen.getByRole("button", { name: "новият" }).getAttribute("aria-pressed")).toBe("true");
});
