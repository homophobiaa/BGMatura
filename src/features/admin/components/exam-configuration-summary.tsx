import { CircleAlert, ShieldCheck } from "lucide-react";
import { examVerificationLabels, formatPoints, type ExamConfigurationChoice } from "../exam-draft";
import { questionTypeLabels } from "../question-list-filters";

function durationText(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} мин.`;
  return rest === 0 ? `${hours} ч.` : `${hours} ч. ${rest} мин.`;
}

/**
 * The selected configuration's blueprint. Sources and the check date are public with a
 * published exam; the reviewer and the verification gaps are internal editorial notes,
 * so they are kept in a separate, clearly labelled block.
 */
export function ExamConfigurationSummary({ configuration }: { configuration: ExamConfigurationChoice }) {
  if (!configuration.valid) {
    return <p className="flex items-start gap-2 rounded-lg bg-surface-soft p-4 text-error">
      <CircleAlert aria-hidden="true" className="mt-1 size-5 shrink-0" />
      Разпределението на тази конфигурация не може да се прочете. Избери друга конфигурация.
    </p>;
  }
  const verified = configuration.verification !== "UNVERIFIED";
  return <div className="space-y-4 rounded-lg bg-surface-soft p-4 md:p-6">
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <span className={`inline-flex items-center gap-2 text-label ${verified ? "text-success" : "text-warning"}`}>
        {verified ? <ShieldCheck aria-hidden="true" className="size-5" /> : <CircleAlert aria-hidden="true" className="size-5" />}
        {examVerificationLabels[configuration.verification]}
      </span>
      {!verified && <span className="text-caption text-muted">С непроверено разпределение матурата не може да се публикува.</span>}
    </div>

    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {[
        ["Времетраене", durationText(configuration.durationMinutes)],
        ["Позиции", String(configuration.slots.length)],
        ["Точки общо", formatPoints(configuration.maximumPoints)],
        ["Праг", configuration.passingPoints === null ? "Няма" : formatPoints(configuration.passingPoints)],
      ].map(([term, value]) => <div key={term} className="rounded-md bg-canvas p-3">
        <dt className="text-caption text-muted">{term}</dt>
        <dd className="text-title tabular-nums text-ink">{value}</dd>
      </div>)}
    </dl>

    <ol aria-label="Части на разпределението" className="space-y-2">
      {configuration.sections.map((section, index) => <li key={index} className="space-y-1">
        <p className="text-label">Част {index + 1} · {durationText(section.durationMinutes)}</p>
        <ul className="list-disc space-y-1 pl-6 text-caption">
          {section.tasks.map((task, taskIndex) => <li key={taskIndex}>
            {task.count} × {questionTypeLabels[task.type]}, по {formatPoints(task.points)} т.
          </li>)}
        </ul>
      </li>)}
    </ol>

    <div className="grid gap-4 md:grid-cols-2">
      <section aria-labelledby="configuration-public" className="space-y-2">
        <h3 id="configuration-public" className="font-sans text-label">Вижда се от учениците</h3>
        {configuration.sources.length === 0
          ? <p className="text-caption text-muted">Няма посочени източници.</p>
          : <ul className="space-y-1 text-caption [overflow-wrap:anywhere]">{configuration.sources.map((source) =>
            <li key={source}><a href={source} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-4">{source}</a></li>)}</ul>}
        <p className="text-caption text-muted">Проверено на: {configuration.checkedOn ?? "няма дата"}</p>
      </section>
      <section aria-labelledby="configuration-internal" className="space-y-2 rounded-md border border-dashed border-border-control p-3">
        <h3 id="configuration-internal" className="font-sans text-label">Вътрешни бележки (не се показват)</h3>
        <p className="text-caption">Проверил: {configuration.reviewer ?? "не е посочено"}</p>
        {configuration.gaps.length > 0 && <ul className="list-disc space-y-1 pl-5 text-caption">
          {configuration.gaps.map((gap) => <li key={gap}>{gap}</li>)}
        </ul>}
      </section>
    </div>
  </div>;
}
