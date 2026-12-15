import { CircleCheck, CircleMinus, CircleX, Clock, PenLine } from "lucide-react";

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
 * written work shown as self-review without a made-up total. The bars grow once when the page first
 * renders (`@starting-style`, `base` duration, staggered); with reduced motion they are simply there.
 */
export function ResultSummary({ result, total }: { result: AttemptResultView; total: number }) {
  const hasObjective = result.objectiveMaximumPoints > 0;
  const share = hasObjective ? result.earnedPoints / result.objectiveMaximumPoints : 0;

  return (
    <section aria-labelledby="summary-heading" className="grid gap-8 rounded-lg bg-surface-card p-4 md:grid-cols-[minmax(0,18rem)_1fr] md:p-8">
      <div className="space-y-3">
        <h2 id="summary-heading" className="text-title">Точки от автоматично проверените задачи</h2>
        {hasObjective ? (
          <p className="font-serif text-ink">
            <span className="text-[3.5rem] leading-none tabular-nums md:text-[4.5rem]">{formatScore(result.earnedPoints)}</span>
            <span className="text-display-md text-muted"> / {formatScore(result.objectiveMaximumPoints)}</span>
          </p>
        ) : (
          <p className="text-body-lg text-ink">В този вариант няма автоматично проверявани задачи.</p>
        )}
        {hasObjective && (
          <div aria-hidden="true" className="h-2 overflow-hidden rounded-pill bg-canvas">
            <div className="h-full origin-left rounded-pill bg-primary transition-transform duration-(--duration-moderate) ease-enter starting:scale-x-0 motion-reduce:transition-none"
              style={{ transform: `scaleX(${share})` }} />
          </div>
        )}
        <p className="text-caption text-muted">Отговорени задачи: {result.answered} от {total}</p>
      </div>

      <div className="space-y-4">
        <div aria-hidden="true" className="flex h-4 gap-1 overflow-hidden rounded-pill">
          {segments.map(({ key, bar }, index) => result[key] > 0 && (
            <div key={key} className={`h-full origin-left rounded-pill ${bar} transition-transform duration-(--duration-base) ease-enter starting:scale-x-0 motion-reduce:transition-none`}
              style={{ flexGrow: result[key], transitionDelay: `${index * 40}ms` }} />
          ))}
        </div>
        <ul aria-label="Разпределение на отговорите" className="grid gap-3 sm:grid-cols-2">
          {segments.map(({ key, label, Icon, text }) => (
            <li key={key} className="flex items-center gap-3">
              <Icon aria-hidden="true" className={`size-5 shrink-0 ${text}`} />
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
