import type { AttemptQuestionView } from "@/features/attempts/attempt-view";

/**
 * A finished question's outcome. "unanswered" is kept apart from "incorrect", and written work is
 * "self-review" or "ungraded", never a made-up score.
 */
export type QuestionOutcome = "correct" | "partial" | "incorrect" | "unanswered" | "self-review" | "ungraded";

export function questionOutcome(item: AttemptQuestionView): QuestionOutcome {
  if (item.answer === null) return "unanswered";
  const evaluation = item.evaluation;
  if (!evaluation) return "ungraded";
  if (evaluation.status === "self-review") return "self-review";
  if (evaluation.status === "ungraded") return "ungraded";
  if (item.correct) return "correct";
  return evaluation.earnedPoints > 0 ? "partial" : "incorrect";
}

/** Wording from DESIGN.md §2 (Вярно · Грешно · Частично вярно · За самооценка). */
export const outcomeLabels: Record<QuestionOutcome, string> = {
  correct: "Вярно",
  partial: "Частично вярно",
  incorrect: "Грешно",
  unanswered: "Без отговор",
  "self-review": "За самооценка",
  ungraded: "Без автоматична оценка",
};

export type ReviewFilter = "all" | "mistakes" | "unanswered" | "written";

export function matchesFilter(outcome: QuestionOutcome, filter: ReviewFilter): boolean {
  if (filter === "all") return true;
  if (filter === "mistakes") return outcome === "incorrect" || outcome === "partial";
  if (filter === "unanswered") return outcome === "unanswered";
  return outcome === "self-review" || outcome === "ungraded";
}

/** Points with a decimal comma, as Bulgarian students write them. */
export function formatScore(points: number): string {
  return points.toLocaleString("bg-BG", { maximumFractionDigits: 2 });
}
