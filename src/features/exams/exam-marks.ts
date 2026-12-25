/**
 * The tasks a student marked to come back to. A note for the student only: it stays in this browser, never reaches the
 * server, has no effect on the result, and is removed when the exam is handed in.
 */
const marksKey = (attemptId: string): string => `bgmatura:exam-marked:${attemptId}`;

export function parseMarks(stored: string | null): string[] {
  if (!stored) return [];
  try {
    const value: unknown = JSON.parse(stored);
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function readMarks(attemptId: string): string[] {
  try { return parseMarks(window.localStorage.getItem(marksKey(attemptId))); } catch { return []; }
}

/** Storage can be full or switched off; the marks then last until the page is closed. */
export function storeMarks(attemptId: string, questionIds: readonly string[]): void {
  try {
    if (questionIds.length > 0) window.localStorage.setItem(marksKey(attemptId), JSON.stringify(questionIds));
    else window.localStorage.removeItem(marksKey(attemptId));
  } catch { /* see above */ }
}
