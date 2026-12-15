import { describe, expect, it } from "vitest";

import type { Question } from "@/features/questions/types";
import {
  answerFromDraft, autosaveDelay, draftFromAnswer, draftHasAnswer, overallSaveStatus, parseUnsavedDrafts,
} from "./exam-drafts";

const choice: Question = { id: "q1", type: "multiple-choice", prompt: "?", options: [{ id: "o1", text: "a" }] };
const essay: Question = { id: "q2", type: "argumentative-writing", prompt: "?" };

describe("exam drafts", () => {
  it("round-trips answers and drafts, keeping text exactly as typed", () => {
    expect(draftFromAnswer(null)).toBe("");
    expect(draftFromAnswer({ questionId: "q1", type: "multiple-choice", selectedOptionId: null })).toBe("");
    expect(answerFromDraft(choice, "o1")).toEqual({ questionId: "q1", type: "multiple-choice", selectedOptionId: "o1" });
    expect(answerFromDraft(choice, "")).toEqual({ questionId: "q1", type: "multiple-choice", selectedOptionId: null });
    const text = "  Първи ред\nвтори ред  ";
    expect(draftFromAnswer(answerFromDraft(essay, text))).toBe(text);
  });

  it("treats whitespace-only text as no answer", () => {
    expect(draftHasAnswer(essay, " \n ")).toBe(false);
    expect(draftHasAnswer(essay, " а ")).toBe(true);
    expect(draftHasAnswer(choice, "")).toBe(false);
  });

  it("saves a choice at once and text after a pause", () => {
    expect(autosaveDelay(choice)).toBe(0);
    expect(autosaveDelay(essay)).toBeGreaterThan(0);
  });

  it("reports failures before work in progress", () => {
    expect(overallSaveStatus([])).toBe("saved");
    expect(overallSaveStatus(["saved", "unsaved"])).toBe("unsaved");
    expect(overallSaveStatus(["unsaved", "saving"])).toBe("saving");
    expect(overallSaveStatus(["saving", "failed", "saved"])).toBe("failed");
  });

  it("reads only string drafts back from storage and ignores anything malformed", () => {
    expect(parseUnsavedDrafts(null)).toEqual({});
    expect(parseUnsavedDrafts("not json")).toEqual({});
    expect(parseUnsavedDrafts("[1]")).toEqual({});
    expect(parseUnsavedDrafts(JSON.stringify({ q1: "текст", q2: 3 }))).toEqual({ q1: "текст" });
  });
});
