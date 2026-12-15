import type { Question, SubmittedAnswer } from "@/features/questions/types";

/**
 * Conversions between what the server stores for an exam answer and the draft string the answer
 * controls use (see `AnswerDrafts`): the chosen option id, or the text exactly as typed. An empty
 * draft means "no answer"; saving it clears the answer on the server.
 */
export function draftFromAnswer(answer: SubmittedAnswer | null): string {
  if (answer === null) return "";
  return answer.type === "multiple-choice" ? answer.selectedOptionId ?? "" : answer.text;
}

export function answerFromDraft(question: Question, draft: string): SubmittedAnswer {
  if (question.type === "multiple-choice") {
    return { questionId: question.id, type: "multiple-choice", selectedOptionId: draft === "" ? null : draft };
  }
  return { questionId: question.id, type: question.type, text: draft };
}

/** Whether the server will store anything for this draft: an option, or text with a visible character. */
export function draftHasAnswer(question: Pick<Question, "type">, draft: string): boolean {
  return question.type === "multiple-choice" ? draft !== "" : /\S/.test(draft);
}

/**
 * How long to wait after the last change before saving. A choice is saved at once; typing waits for a
 * short pause, so a save is not sent for every key while it still bounds how much text can be lost.
 */
export function autosaveDelay(question: Pick<Question, "type">): number {
  return question.type === "multiple-choice" ? 0 : 1200;
}

export type SaveStatus = "saved" | "unsaved" | "saving" | "failed";

/** One line for the whole exam, shown next to the timer. Failures matter most, then work in progress. */
export function overallSaveStatus(statuses: readonly SaveStatus[]): SaveStatus {
  if (statuses.includes("failed")) return "failed";
  if (statuses.includes("saving")) return "saving";
  if (statuses.includes("unsaved")) return "unsaved";
  return "saved";
}

/**
 * Drafts kept in this tab's sessionStorage while they are not yet saved, so an accidental refresh can
 * offer them back. They never leave the browser, and a saved answer removes its entry.
 */
export function unsavedDraftsKey(attemptId: string): string {
  return `bgmatura:exam-unsaved:${attemptId}`;
}

export function parseUnsavedDrafts(stored: string | null): Record<string, string> {
  if (!stored) return {};
  try {
    const value: unknown = JSON.parse(stored);
    if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
  } catch {
    return {};
  }
}
