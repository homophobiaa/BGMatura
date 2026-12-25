// @vitest-environment jsdom
import "@/test-support/dom";

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { AttemptQuestionView, AttemptView } from "../attempt-view";

const api = vi.hoisted(() => ({
  readPracticeAttempt: vi.fn(),
  submitPracticeAnswer: vi.fn(),
  savePracticePosition: vi.fn(),
  finishPracticeAttempt: vi.fn(),
  startPracticeAttempt: vi.fn(),
  retryPracticeMistakes: vi.fn(),
}));
vi.mock("./practice-api", () => api);
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

import { PracticeSession } from "./practice-session";

const ids = {
  attempt: "4c6b5a3e-2f1d-4c8b-9a7e-6d5c4b3a2f10",
  topic: "5c6b5a3e-2f1d-4c8b-9a7e-6d5c4b3a2f10",
  first: "6c6b5a3e-2f1d-4c8b-9a7e-6d5c4b3a2f10",
  second: "7c6b5a3e-2f1d-4c8b-9a7e-6d5c4b3a2f10",
  right: "8c6b5a3e-2f1d-4c8b-9a7e-6d5c4b3a2f10",
  wrong: "9c6b5a3e-2f1d-4c8b-9a7e-6d5c4b3a2f10",
};

const choice: AttemptQuestionView = {
  question: { id: ids.first, type: "multiple-choice", prompt: "Коя дума е съществително?", options: [{ id: ids.wrong, text: "бягам" }, { id: ids.right, text: "маса" }] },
  passageIds: [], image: null, position: 0, answer: null, revision: 0,
};
const written: AttemptQuestionView = { question: { id: ids.second, type: "short-response", prompt: "Напиши „тест“." }, passageIds: [], image: null, position: 1, answer: null, revision: 0 };
const view: AttemptView = { id: ids.attempt, title: "Тестова тема", mode: "PRACTICE", state: "ACTIVE", position: 0, passages: [], questions: [choice, written], result: null };

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("PracticeSession answer feedback (#187)", () => {
  it("choreographs and announces a fresh grade once, and never replays it on return", async () => {
    api.readPracticeAttempt.mockResolvedValue({ ok: true, value: view });
    api.savePracticePosition.mockImplementation((_attempt: string, position: number) => Promise.resolve({ ok: true, value: { position } }));
    api.submitPracticeAnswer.mockResolvedValue({ ok: true, value: {
      ...choice, revision: 1,
      answer: { questionId: ids.first, type: "multiple-choice", selectedOptionId: ids.wrong },
      evaluation: { status: "scored", earnedPoints: 0, maximumPoints: 1 }, correct: false,
      feedback: { explanation: "Обяснение.", correctOptionId: ids.right },
    } });
    const user = userEvent.setup();
    const { container } = render(<PracticeSession attemptId={ids.attempt} topicId={ids.topic} lessons={[]} />);
    const session = () => container.querySelector(".practice-session");

    await user.click(await screen.findByLabelText("бягам"));
    expect(session()?.hasAttribute("data-feedback-reveal")).toBe(false);
    await user.click(screen.getByRole("button", { name: "Провери отговора" }));

    expect(await screen.findByText("Обяснение.")).toBeTruthy();
    expect(session()?.hasAttribute("data-feedback-reveal")).toBe(true);
    expect(screen.getByText("Отговорът е грешен. 0 от 1 т.").getAttribute("role")).toBe("status");
    expect(document.activeElement?.id).toBe("current-question");
    expect(container.querySelector("[data-feedback-explanation]")).not.toBeNull();

    await user.click(screen.getByRole("button", { name: "Следващ въпрос" }));
    await user.click(screen.getByRole("button", { name: "Предишен въпрос" }));
    expect(screen.getByText("Обяснение.")).toBeTruthy();
    expect(session()?.hasAttribute("data-feedback-reveal")).toBe(false);
    expect(container.querySelector('p[role="status"].sr-only')?.textContent).toBe("");
  });

  it("saves positions one after another so each names the position stored before it", async () => {
    api.readPracticeAttempt.mockResolvedValue({ ok: true, value: view });
    const expectedPositions: number[] = [];
    api.savePracticePosition.mockImplementation((_attempt: string, position: number, expected: number) => {
      expectedPositions.push(expected);
      return Promise.resolve({ ok: true, value: { position } });
    });
    const user = userEvent.setup();
    render(<PracticeSession attemptId={ids.attempt} topicId={ids.topic} lessons={[]} />);
    await screen.findByLabelText("бягам");
    await user.click(screen.getByRole("button", { name: "Пропусни засега" }));
    await user.click(screen.getByRole("button", { name: "Предишен въпрос" }));
    await user.click(screen.getByRole("button", { name: "Пропусни засега" }));
    await vi.waitFor(() => expect(expectedPositions).toEqual([0, 1, 0]));
  });

  it("sends an answer only after the position saves before it are stored", async () => {
    api.readPracticeAttempt.mockResolvedValue({ ok: true, value: view });
    const order: string[] = [];
    let releaseSave: () => void = () => undefined;
    api.savePracticePosition.mockImplementation((_attempt: string, position: number) => new Promise((resolve) => {
      releaseSave = () => { order.push(`position ${position}`); resolve({ ok: true, value: { position } }); };
    }));
    api.submitPracticeAnswer.mockImplementation(() => {
      order.push("answer");
      return new Promise(() => undefined);
    });
    const user = userEvent.setup();
    render(<PracticeSession attemptId={ids.attempt} topicId={ids.topic} lessons={[]} />);
    await screen.findByLabelText("бягам");
    await user.click(screen.getByRole("button", { name: "Пропусни засега" }));
    await user.type(screen.getByLabelText("Напиши „тест“."), "тест");
    await user.click(screen.getByRole("button", { name: "Провери отговора" }));
    expect(order).toEqual([]);
    releaseSave();
    await vi.waitFor(() => expect(order).toEqual(["position 1", "answer"]));
  });
});

describe("PracticeSession on the keyboard (#301)", () => {
  const graded = (correct: boolean): AttemptQuestionView => ({
    ...choice, revision: 1, correct,
    answer: { questionId: ids.first, type: "multiple-choice", selectedOptionId: correct ? ids.right : ids.wrong },
    evaluation: { status: "scored", earnedPoints: correct ? 1 : 0, maximumPoints: 1 },
    feedback: { explanation: "Обяснение.", correctOptionId: ids.right },
  });

  it("chooses with the matura's letters or a number, then Enter checks and goes on", async () => {
    api.readPracticeAttempt.mockResolvedValue({ ok: true, value: view });
    api.savePracticePosition.mockImplementation((_attempt: string, position: number) => Promise.resolve({ ok: true, value: { position } }));
    api.submitPracticeAnswer.mockResolvedValue({ ok: true, value: graded(true) });
    const user = userEvent.setup();
    render(<PracticeSession attemptId={ids.attempt} topicId={ids.topic} lessons={[]} />);
    const first = await screen.findByRole<HTMLInputElement>("radio", { name: "бягам" });
    // The question has the focus from the start, so the keys work at once.
    expect(document.activeElement?.id).toBe("current-question");

    await user.keyboard("{Enter}");
    expect(api.submitPracticeAnswer).not.toHaveBeenCalled();
    await user.keyboard("1");
    expect(first.checked).toBe(true);
    await user.keyboard("б");
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "маса" }).checked).toBe(true);
    await user.keyboard("{Enter}");
    expect(await screen.findByText("Обяснение.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Въпрос 1, вярно" })).toBeTruthy();
    await user.keyboard("{Enter}");
    expect(await screen.findByLabelText("Напиши „тест“.")).toBeTruthy();
  });

  it("types letters into a written answer instead of treating them as shortcuts", async () => {
    api.readPracticeAttempt.mockResolvedValue({ ok: true, value: { ...view, position: 1 } });
    const user = userEvent.setup();
    render(<PracticeSession attemptId={ids.attempt} topicId={ids.topic} lessons={[]} />);
    const field = await screen.findByLabelText<HTMLInputElement>("Напиши „тест“.");
    await user.type(field, "аб1");
    expect(field.value).toBe("аб1");
  });

  it("offers only the mistakes again when there are some", async () => {
    const finished = (correct: boolean): AttemptView => ({ ...view, state: "SUBMITTED", questions: [graded(correct)], result: {
      answered: 1, unanswered: 0, correct: correct ? 1 : 0, incorrect: correct ? 0 : 1, selfReview: 0, ungraded: 0, earnedPoints: correct ? 1 : 0, objectiveMaximumPoints: 1,
    } });
    api.retryPracticeMistakes.mockResolvedValue({ ok: false, message: "Проба." });
    api.readPracticeAttempt.mockResolvedValue({ ok: true, value: finished(false) });
    const user = userEvent.setup();
    render(<PracticeSession attemptId={ids.attempt} topicId={ids.topic} lessons={[]} />);
    expect(await screen.findByRole("heading", { name: "0 от 1 верни" })).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Повтори само сгрешените" }));
    expect(api.retryPracticeMistakes).toHaveBeenCalledWith(ids.attempt);

    cleanup();
    api.readPracticeAttempt.mockResolvedValue({ ok: true, value: finished(true) });
    render(<PracticeSession attemptId={ids.attempt} topicId={ids.topic} lessons={[]} />);
    expect(await screen.findByRole("heading", { name: "1 от 1 верни" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Повтори само сгрешените" })).toBeNull();
  });
});
