"use client";

import { ArrowDown, ArrowUp, CircleAlert, History, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { checkPositions, formatPoints, moveEntry, pointsProblem, type BlueprintSlot, type ExamQuestionEntry, type PositionCheck } from "../exam-draft";
import { assessmentModeLabels, questionTypeLabels } from "../question-list-filters";

type Direction = "up" | "down";

function slotText(slot: BlueprintSlot) {
  return `Част ${slot.sectionIndex + 1} · ${questionTypeLabels[slot.type]} · ${formatPoints(slot.points)} т.`;
}

function PositionHint({ check }: { check: PositionCheck }) {
  if (check.kind === "beyond-blueprint") {
    return <p className="flex items-start gap-2 text-caption text-warning"><CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />Извън разпределението: конфигурацията няма толкова позиции.</p>;
  }
  if (check.kind === "matches") return <p className="text-caption text-muted">По разпределение: {slotText(check.slot)}</p>;
  const reason = check.kind === "type-mismatch" ? "видът не съвпада" : "точките не съвпадат";
  return <p className="flex items-start gap-2 text-caption text-warning">
    <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />По разпределение: {slotText(check.slot)} ({reason})
  </p>;
}

/**
 * The exam's ordered question links and their point allocations. Every control is a
 * button or a labelled input, so order and points can be changed with the keyboard
 * alone; after a move, focus follows the moved question.
 */
export function ExamQuestionList({ entries, slots, disabled, errorsFor, onChange }: {
  entries: readonly ExamQuestionEntry[];
  slots: readonly BlueprintSlot[];
  disabled: boolean;
  errorsFor: (index: number) => string[];
  onChange: (entries: ExamQuestionEntry[], announcement: string) => void;
}) {
  const controls = useRef(new Map<string, HTMLButtonElement>());
  // Where focus goes once the parent has re-rendered the list after a move or removal.
  const pendingFocus = useRef<{ id: string; direction: Direction } | null>(null);
  const checks = checkPositions(entries, slots);

  useEffect(() => {
    const target = pendingFocus.current;
    if (!target) return;
    pendingFocus.current = null;
    const preferred = controls.current.get(`${target.id}:${target.direction}`);
    const other = controls.current.get(`${target.id}:${target.direction === "up" ? "down" : "up"}`);
    (preferred && !preferred.disabled ? preferred : other)?.focus();
  }, [entries]);

  function move(index: number, direction: Direction) {
    const target = direction === "up" ? index - 1 : index + 1;
    const entry = entries[index];
    if (!entry) return;
    pendingFocus.current = { id: entry.question.id, direction };
    onChange(moveEntry(entries, index, target), `Въпросът е преместен на позиция ${target + 1}.`);
  }

  function remove(index: number) {
    const neighbour = entries[index + 1] ?? entries[index - 1];
    pendingFocus.current = neighbour ? { id: neighbour.question.id, direction: "up" } : null;
    onChange(entries.filter((_, position) => position !== index), `Въпрос ${index + 1} е премахнат от матурата.`);
  }

  function setPoints(index: number, points: string) {
    onChange(entries.map((entry, position) => position === index ? { ...entry, points } : entry), "");
  }

  if (entries.length === 0) {
    return <div className="rounded-lg border border-dashed border-border-control p-6 text-center">
      <p>Още няма въпроси.</p>
      <p className="text-caption text-muted">Добави ги от <a href="#exam-question-picker" className="text-primary underline underline-offset-4">банката с въпроси</a>.</p>
    </div>;
  }

  return <ol aria-label="Въпроси в матурата" className="space-y-3">
    {entries.map((entry, index) => {
      const { question } = entry;
      const position = index + 1;
      const written = question.assessmentMode !== "OBJECTIVE";
      const problem = pointsProblem(entry.points);
      const serverErrors = errorsFor(index);
      const pointsId = `exam-points-${question.id}`;
      const hintId = `${pointsId}-hint`;
      const errorId = `${pointsId}-error`;
      return <li key={question.id}
        className={cn("rounded-lg bg-surface-card p-4 transition-[opacity,translate] duration-(--duration-base) ease-enter",
          "starting:translate-y-(--motion-distance-sm) starting:opacity-0",
          serverErrors.length > 0 && "outline-2 outline-offset-2 outline-error")}>
        <div className="flex gap-3 sm:gap-4">
          <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-md bg-canvas font-serif text-title tabular-nums text-ink">{position}</span>
          <div className="min-w-0 flex-1 space-y-2">
            <p className="line-clamp-3 [overflow-wrap:anywhere]"><span className="sr-only">Въпрос {position}: </span>{question.prompt}</p>
            <p className="text-caption text-muted">
              {questionTypeLabels[question.type]} · {assessmentModeLabels[question.assessmentMode]}
              {question.topics.length > 0 && <> · {question.topics.join(", ")}</>}
            </p>
            {question.status === "DRAFT" && <p className="flex items-start gap-2 text-caption text-warning">
              <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />Чернова в банката: публикувай въпроса, преди да публикуваш матурата.</p>}
            {question.changedSinceExamSave && <p className="flex items-start gap-2 text-caption text-warning">
              <History aria-hidden="true" className="mt-0.5 size-4 shrink-0" />Въпросът е редактиран след последното запазване на матурата. Прегледай го.</p>}
            <PositionHint check={checks[index] ?? { kind: "beyond-blueprint" }} />

            <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
              <div className="w-40">
                <label htmlFor={pointsId} className="mb-1 block text-label">Точки за въпрос {position}</label>
                <Input id={pointsId} inputMode="decimal" value={entry.points} disabled={disabled}
                  aria-invalid={problem !== null || serverErrors.length > 0 || undefined}
                  aria-describedby={[hintId, problem || serverErrors.length ? errorId : null].filter(Boolean).join(" ")}
                  onChange={(event) => setPoints(index, event.target.value)} />
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="secondary" disabled={disabled || index === 0} aria-label={`Премести въпрос ${position} нагоре`}
                  ref={(element) => { if (element) controls.current.set(`${question.id}:up`, element); else controls.current.delete(`${question.id}:up`); }}
                  onClick={() => move(index, "up")}><ArrowUp aria-hidden="true" /></Button>
                <Button type="button" variant="secondary" disabled={disabled || index === entries.length - 1} aria-label={`Премести въпрос ${position} надолу`}
                  ref={(element) => { if (element) controls.current.set(`${question.id}:down`, element); else controls.current.delete(`${question.id}:down`); }}
                  onClick={() => move(index, "down")}><ArrowDown aria-hidden="true" /></Button>
                <Button type="button" variant="secondary" disabled={disabled} aria-label={`Премахни въпрос ${position}`}
                  onClick={() => remove(index)}><X aria-hidden="true" /></Button>
              </div>
            </div>
            <p id={hintId} className="text-caption text-muted">
              {written ? "Писмен отговор: точките са само разпределение. Системата не дава резултат за него." : "Оценява се автоматично."}
            </p>
            {(problem || serverErrors.length > 0) && <ul id={errorId} className="space-y-1 text-caption text-error">
              {[...new Set([problem, ...serverErrors].filter((message): message is string => Boolean(message)))].map((message) => <li key={message}>{message}</li>)}
            </ul>}
          </div>
        </div>
      </li>;
    })}
  </ol>;
}
