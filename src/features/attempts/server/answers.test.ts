import { describe, expect, it, vi } from "vitest";

import type { MultipleChoiceDefinition, ShortResponseDefinition, ExtendedResponseDefinition } from "@/features/questions/server/contracts";
import { evaluateAnswer, questionFeedback, sameAnswer, validateAnswer } from "./answers";

vi.mock("server-only", () => ({}));

const choiceId = "00000000-0000-4000-8000-000000000001";
const shortId = "00000000-0000-4000-8000-000000000002";
const writtenId = "00000000-0000-4000-8000-000000000003";
const right = "00000000-0000-4000-8000-00000000000a";
const wrong = "00000000-0000-4000-8000-00000000000b";

// The question's own maximum is deliberately different from every allocation used below.
const choice: MultipleChoiceDefinition = {
  id: choiceId, type: "multiple-choice", prompt: "Коя дума е съществително?",
  options: [{ id: wrong, text: "бягам" }, { id: right, text: "маса" }],
  assessment: { mode: "objective", maximumPoints: 7, explanation: "„Маса“ назовава предмет.", correctOptionId: right },
};
const short: ShortResponseDefinition = {
  id: shortId, type: "short-response", prompt: "Кой е авторът на „Под игото“?",
  assessment: { mode: "objective", maximumPoints: 7, explanation: "Иван Вазов.", acceptedAnswers: ["Иван Вазов"], caseSensitive: false },
};
const written: ExtendedResponseDefinition = {
  id: writtenId, type: "extended-response", prompt: "Опиши героя.",
  assessment: { mode: "self-review", referenceGuidance: "Насоки.", rubric: [{ id: "idea", description: "Теза", indicativePoints: 4 }] },
};

describe("evaluateAnswer", () => {
  it("awards the captured allocation, not the question's own maximum", () => {
    expect(evaluateAnswer(choice, { questionId: choiceId, type: "multiple-choice", selectedOptionId: right }, 2.5))
      .toEqual({ evaluation: { status: "scored", earnedPoints: 2.5, maximumPoints: 2.5 }, correct: true });
    expect(evaluateAnswer(short, { questionId: shortId, type: "short-response", text: "  иван вазов. " }, 1.25))
      .toEqual({ evaluation: { status: "scored", earnedPoints: 1.25, maximumPoints: 1.25 }, correct: true });
  });

  it("scores a wrong or blank objective answer as zero of the allocation", () => {
    expect(evaluateAnswer(choice, { questionId: choiceId, type: "multiple-choice", selectedOptionId: wrong }, 2))
      .toEqual({ evaluation: { status: "scored", earnedPoints: 0, maximumPoints: 2 }, correct: false });
    expect(evaluateAnswer(short, { questionId: shortId, type: "short-response", text: "Христо Ботев" }, 2))
      .toEqual({ evaluation: { status: "scored", earnedPoints: 0, maximumPoints: 2 }, correct: false });
    expect(evaluateAnswer(short, { questionId: shortId, type: "short-response", text: "" }, 2))
      .toEqual({ evaluation: { status: "scored", earnedPoints: 0, maximumPoints: 2 }, correct: false });
  });

  it("keeps correctness for a zero-point allocation", () => {
    expect(evaluateAnswer(choice, { questionId: choiceId, type: "multiple-choice", selectedOptionId: right }, 0))
      .toEqual({ evaluation: { status: "scored", earnedPoints: 0, maximumPoints: 0 }, correct: true });
  });

  it("leaves an ambiguous Latin-letter response ungraded, with no correctness", () => {
    expect(evaluateAnswer(short, { questionId: shortId, type: "short-response", text: "Ivan Vazov" }, 2))
      .toEqual({ evaluation: { status: "ungraded", reason: "not-auto-gradable" }, correct: null });
  });

  it("never scores written work, whatever its rubric's indicative points", () => {
    expect(evaluateAnswer(written, { questionId: writtenId, type: "extended-response", text: "Моят отговор." }, null))
      .toEqual({ evaluation: { status: "self-review" }, correct: null });
  });

  it("refuses an objective question without a captured allocation", () => {
    expect(() => evaluateAnswer(choice, { questionId: choiceId, type: "multiple-choice", selectedOptionId: right }, null))
      .toThrow("Missing captured objective allocation");
  });
});

describe("validateAnswer", () => {
  it("treats a blank answer as no answer", () => {
    expect(validateAnswer(short, { questionId: shortId, type: "short-response", text: " \n " })).toBeNull();
    expect(validateAnswer(choice, { questionId: choiceId, type: "multiple-choice", selectedOptionId: null })).toBeNull();
  });

  it("refuses an answer for another question, of another type, or with an option the question does not offer", () => {
    expect(() => validateAnswer(short, { questionId: choiceId, type: "short-response", text: "Вазов" })).toThrow();
    expect(() => validateAnswer(short, { questionId: shortId, type: "extended-response", text: "Вазов" })).toThrow();
    expect(() => validateAnswer(choice, { questionId: choiceId, type: "multiple-choice", selectedOptionId: shortId })).toThrow();
  });
});

describe("sameAnswer", () => {
  it("compares the exact stored value, so a repeated save is recognised and a different one is not", () => {
    const answer = { questionId: shortId, type: "short-response", text: "Вазов" } as const;
    expect(sameAnswer(answer, { ...answer })).toBe(true);
    expect(sameAnswer(answer, { ...answer, text: "вазов" })).toBe(false);
    expect(sameAnswer(null, null)).toBe(true);
    expect(sameAnswer(answer, null)).toBe(false);
  });
});

describe("questionFeedback", () => {
  it("returns the key and explanation for objective questions and guidance for written ones", () => {
    expect(questionFeedback(choice)).toEqual({ explanation: "„Маса“ назовава предмет.", correctOptionId: right });
    expect(questionFeedback(short)).toEqual({ explanation: "Иван Вазов.", acceptedAnswers: ["Иван Вазов"] });
    expect(questionFeedback(written)).toEqual({ referenceGuidance: "Насоки.", rubric: [{ id: "idea", description: "Теза", indicativePoints: 4 }] });
  });
});
