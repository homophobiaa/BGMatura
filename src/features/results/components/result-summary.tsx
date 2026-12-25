import { CelebrationSparks } from "@/components/celebration-sparks";
import { CountUp } from "@/components/count-up";
import { Minus } from "lucide-react";

import type { AttemptQuestionView, AttemptResultView } from "@/features/attempts/attempt-view";
import { placeParts, type ExamPart } from "@/features/exams/exam-parts";
import { PenSign } from "@/features/questions/components/pen-sign";
import { formatScore, outcomeLabels, questionOutcome, type QuestionOutcome } from "../outcome";

const counts = [
  { key: "correct", one: "вярна", many: "верни" },
  { key: "incorrect", one: "грешна или частично вярна", many: "грешни или частично верни" },
  { key: "unanswered", one: "без отговор", many: "без отговор" },
  { key: "selfReview", one: "за самооценка", many: "за самооценка" },
  { key: "ungraded", one: "без автоматична оценка", many: "без автоматична оценка" },
] as const;

/** The address of a task in the review below. */
export const reviewAnchor = (index: number): string => `zadacha-${index + 1}`;

/** What a teacher would put in the box: a tick, a cross, a dash for work without a verdict, or nothing. */
function BoxSign({ outcome, number }: { outcome: QuestionOutcome; number: number }) {
  if (outcome === "correct") return <PenSign right className="size-7 text-success" />;
  if (outcome === "incorrect" || outcome === "partial") return <PenSign right={false} className="size-7 text-primary" />;
  if (outcome === "unanswered") return number;
  return <Minus aria-hidden="true" strokeWidth={4} className="size-6 text-pen" />;
}

/**
 * The honest result on the exam paper: points only from automatically checked tasks, the count of every outcome, and a
 * box per task that leads to its review. Written work is shown as self-review, never as points. The score counts up
 * while the sun behind it rises, and 80% or more sends out sparks once (#256); with reduced motion all is simply there.
 */
export function ResultSummary({ result, questions, parts, onOpenTask }: {
  result: AttemptResultView;
  questions: readonly AttemptQuestionView[];
  parts: readonly ExamPart[];
  /** Called before the link to a task is followed, so the review can open that task. */
  onOpenTask: (index: number) => void;
}) {
  const hasObjective = result.objectiveMaximumPoints > 0;
  const placed = placeParts(parts, questions.length);

  return (
    <section aria-labelledby="summary-heading" className="space-y-6">
      <div>
        {hasObjective
          ? <p className="relative w-fit font-serif font-extrabold leading-none text-ink">
            <span className="text-[clamp(5rem,3rem+9vw,9rem)] tabular-nums">{Number.isInteger(result.earnedPoints) ? <CountUp value={result.earnedPoints} /> : formatScore(result.earnedPoints)}</span>
            <span className="text-display-xl text-muted"> / {formatScore(result.objectiveMaximumPoints)}</span>
            <CelebrationSparks share={result.earnedPoints / result.objectiveMaximumPoints} />
          </p>
          : <p className="text-body-lg text-ink">В този вариант няма автоматично проверявани задачи.</p>}
        <h2 id="summary-heading" className="mt-2 font-sans text-body-lg font-bold">Точки от автоматично проверените задачи</h2>
      </div>

      <ul aria-label="Разпределение на отговорите" className="flex flex-wrap gap-x-6 gap-y-1">
        {counts.map(({ key, one, many }) => result[key] > 0 && <li key={key}><strong className="text-ink">{result[key]}</strong> {result[key] === 1 ? one : many}</li>)}
      </ul>

      <div className="space-y-4">{placed.map((part) => <section key={part.number} aria-label={placed.length > 1 ? `Част ${part.number}` : "Задачите"}>
        {placed.length > 1 && <h3 className="mb-2 font-sans text-label text-ink">Част {part.number}</h3>}
        <ol className="flex flex-wrap gap-2">{questions.slice(part.start, part.start + part.questionCount).map((item, offset) => {
          const index = part.start + offset;
          const outcome = questionOutcome(item);
          return <li key={item.question.id}><a href={`#${reviewAnchor(index)}`} onClick={() => onOpenTask(index)} className="question-box"
            aria-label={`Задача ${index + 1}, ${outcomeLabels[outcome].toLocaleLowerCase("bg")}`}><BoxSign outcome={outcome} number={index + 1} /></a></li>;
        })}</ol>
      </section>)}</div>

      <p className="max-w-reading text-caption text-muted">
        Резултатът не е официална оценка и не предсказва успех на изпита. Писмените задачи не получават точки тук: сравни текста си с насоките в прегледа по-долу.
      </p>
    </section>
  );
}
