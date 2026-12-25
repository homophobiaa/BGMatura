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

type StudyLink = { readonly slug: string; readonly title: string };

/** How the automatically checked tasks of one topic went, and where to read about it. */
export interface TopicResult {
  readonly id: string;
  readonly title: string;
  readonly correct: number;
  readonly total: number;
  readonly lessons: readonly StudyLink[];
  /** Works behind the tasks that were not right. */
  readonly works: readonly StudyLink[];
}

/**
 * The checked tasks topic by topic, those with the most tasks still to learn first. A task with two topics counts in
 * both. Written work has no verdict, so it never appears here. An unanswered task counts as not right.
 */
export function resultsByTopic(questions: readonly AttemptQuestionView[]): TopicResult[] {
  const topics = new Map<string, { id: string; title: string; correct: number; total: number; lessons: readonly StudyLink[]; works: Map<string, StudyLink> }>();
  for (const item of questions) {
    if (item.question.type !== "multiple-choice" && item.question.type !== "short-response") continue;
    const right = questionOutcome(item) === "correct";
    for (const { id, title, lessons } of item.related?.topics ?? []) {
      const topic = topics.get(id) ?? { id, title, correct: 0, total: 0, lessons, works: new Map() };
      topic.total++;
      if (right) topic.correct++;
      else for (const work of item.related?.works ?? []) topic.works.set(work.slug, work);
      topics.set(id, topic);
    }
  }
  return [...topics.values()].map((topic) => ({ ...topic, works: [...topic.works.values()] }))
    .sort((a, b) => (b.total - b.correct) - (a.total - a.correct) || a.title.localeCompare(b.title, "bg"));
}

/** Points with a decimal comma, as Bulgarian students write them. */
export function formatScore(points: number): string {
  return points.toLocaleString("bg-BG", { maximumFractionDigits: 2 });
}

/**
 * How long the attempt took, in whole minutes as „1 ч 12 мин“, for the result's heading. Only a
 * display: the server's deadline, not this, decides whether answers were on time. Returns null for a
 * missing or impossible span, so nothing is shown rather than something wrong.
 */
export function formatElapsed(startedAt: string, completedAt: string | null): string | null {
  if (completedAt === null) return null;
  const milliseconds = Date.parse(completedAt) - Date.parse(startedAt);
  if (!Number.isFinite(milliseconds) || milliseconds < 0) return null;
  const totalMinutes = Math.max(1, Math.round(milliseconds / 60_000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} мин`;
  return minutes === 0 ? `${hours} ч` : `${hours} ч ${minutes} мин`;
}
