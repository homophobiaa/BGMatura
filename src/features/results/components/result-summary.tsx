import { CircleCheck, CircleMinus, CircleX, Clock, PenLine } from "lucide-react";

import { ProgressRing } from "@/components/progress-ring";
import type { AttemptResultView } from "@/features/attempts/attempt-view";
import { formatScore } from "../outcome";

const segments = [
  { key: "correct", label: "Верни", Icon: CircleCheck, bar: "bg-success", text: "text-success" },
  { key: "incorrect", label: "Грешни или частично верни", Icon: CircleX, bar: "bg-error", text: "text-error" },
  { key: "unanswered", label: "Без отговор", Icon: CircleMinus, bar: "bg-border-control", text: "text-muted" },
  { key: "selfReview", label: "За самооценка", Icon: PenLine, bar: "bg-coral-decorative", text: "text-primary" },
  { key: "ungraded", label: "Без автоматична оценка", Icon: Clock, bar: "bg-surface-strong", text: "text-muted" },
] as const;

/**
 * The honest result: points only from automatically checked tasks, the counts of every outcome, and
 * written work shown as self-review without a made-up total. The ring's arc fills once within `base`
 * (`.progress-ring-arc`, the focus tier); with reduced motion it is simply there.
 */
export function ResultSummary({ result, total }: { result: AttemptResultView; total: number }) {
  const hasObjective = result.objectiveMaximumPoints > 0;
  const share = hasObjective ? result.earnedPoints / result.objectiveMaximumPoints : 0;

  return (
    <section aria-labelledby="summary-heading" className="assessment-panel grid gap-8 p-4 md:grid-cols-[auto_minmax(0,1fr)] md:items-center md:p-8">
      <div className="flex flex-col items-center gap-3 text-center">
        {hasObjective ? (
          <ProgressRing share={share} className="size-44 md:size-52">
            <p className="font-serif text-ink">
              <span className="block text-[3rem] leading-none tabular-nums md:text-[3.5rem]">{formatScore(result.earnedPoints)}</span>
              <span className="text-title text-muted">/ {formatScore(result.objectiveMaximumPoints)}</span>
            </p>
          </ProgressRing>
        ) : (
          <ProgressRing share={0} className="size-44 md:size-52">
            <PenLine aria-hidden="true" className="size-10 text-primary" />
          </ProgressRing>
        )}
        <p className="text-caption text-muted">Отговорени задачи: {result.answered} от {total}</p>
      </div>

      <div className="min-w-0 space-y-5">
        <div className="space-y-2">
          <h2 id="summary-heading" className="text-display-md">Точки от автоматично проверените задачи</h2>
          {!hasObjective && <p className="text-body-lg text-ink">В този вариант няма автоматично проверявани задачи.</p>}
        </div>
        <div aria-hidden="true" className="flex h-3 gap-1 overflow-hidden rounded-pill">
          {segments.map(({ key, bar }) => result[key] > 0 && (
            <div key={key} className={`h-full rounded-pill ${bar}`} style={{ flexGrow: result[key] }} />
          ))}
        </div>
        <ul aria-label="Разпределение на отговорите" className="grid gap-2 sm:grid-cols-2">
          {segments.map(({ key, label, Icon, text }) => (
            <li key={key} className="outcome-tile">
              <span aria-hidden="true" className={`outcome-tile-icon ${text}`}><Icon className="size-5" /></span>
              <span className="font-serif text-display-md tabular-nums text-ink">{result[key]}</span>
              <span className="text-caption text-muted">{label}</span>
            </li>
          ))}
        </ul>
        <p className="max-w-reading text-caption text-muted">
          Резултатът не е официална оценка и не предсказва успех на изпита. Писмените задачи не получават точки тук: сравни текста си с насоките в прегледа по-долу.
        </p>
      </div>
    </section>
  );
}
