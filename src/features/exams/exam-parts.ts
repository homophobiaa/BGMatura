/** The shape of one part of an exam, as its blueprint gives it. */
export interface ExamPart { readonly durationMinutes: number; readonly questionCount: number }

export interface PlacedPart extends ExamPart {
  readonly number: number;
  /** Zero-based index of the part's first task. */
  readonly start: number;
}

/** Where each part starts. An exam whose parts are unknown, or do not add up to its tasks, is one part. */
export function placeParts(parts: readonly ExamPart[], taskCount: number): PlacedPart[] {
  if (parts.reduce((sum, part) => sum + part.questionCount, 0) !== taskCount) {
    return [{ number: 1, start: 0, questionCount: taskCount, durationMinutes: 0 }];
  }
  let start = 0;
  return parts.map((part, index) => {
    const placed = { ...part, number: index + 1, start };
    start += part.questionCount;
    return placed;
  });
}

/** The next task without an answer after `position`, then from the start. Null when none is left. */
export function nextUnanswered(answered: readonly boolean[], position: number): number | null {
  const open = answered.flatMap((isAnswered, index) => isAnswered || index === position ? [] : [index]);
  return open.find((index) => index > position) ?? open[0] ?? null;
}
