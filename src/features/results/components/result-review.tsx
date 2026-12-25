"use client";

import Link from "next/link";
import { useState } from "react";
import { BookOpen, CircleCheck, CircleMinus, CircleX, Clock, Lightbulb, ListFilter, PenLine } from "lucide-react";

import type { AttemptQuestionView } from "@/features/attempts/attempt-view";
import { ContentImageFigure } from "@/features/images/components/content-image";
import { PassagePanel, passageLabel } from "@/features/passages/components/passage-panel";
import { passagesOf, startsPassageGroup, type Passage } from "@/features/passages/passage";
import { WrittenSelfReview } from "@/features/questions/components/WrittenSelfReview";
import { cn } from "@/lib/utils";
import { formatScore, matchesFilter, outcomeLabels, questionOutcome, type QuestionOutcome, type ReviewFilter } from "../outcome";

/** Icon, text colour, and the coloured start edge of each outcome; the label always says it in words. */
const outcomeStyle: Record<QuestionOutcome, { Icon: typeof CircleCheck; className: string; edge: string }> = {
  correct: { Icon: CircleCheck, className: "text-success", edge: "border-s-success" },
  partial: { Icon: CircleX, className: "text-warning", edge: "border-s-warning" },
  incorrect: { Icon: CircleX, className: "text-error", edge: "border-s-error" },
  unanswered: { Icon: CircleMinus, className: "text-muted", edge: "border-s-border-control" },
  "self-review": { Icon: PenLine, className: "text-primary", edge: "border-s-coral-decorative" },
  ungraded: { Icon: Clock, className: "text-muted", edge: "border-s-border-control" },
};

const filters: { value: ReviewFilter; label: string }[] = [
  { value: "all", label: "Всички" },
  { value: "mistakes", label: "Грешки" },
  { value: "unanswered", label: "Без отговор" },
  { value: "written", label: "Писмени" },
];

/**
 * Every task as it was captured when the exam started (the attempt's snapshot), with the student's answer,
 * the correct or reference answer where there is one, points, the explanation and where to study next.
 */
export function ResultReview({ questions, passages }: { questions: readonly AttemptQuestionView[]; passages: readonly Passage[] }) {
  const [filter, setFilter] = useState<ReviewFilter>("all");
  const items = questions.map((item, index) => ({ item, index, outcome: questionOutcome(item) }));
  const visible = items.filter(({ outcome }) => matchesFilter(outcome, filter));

  return (
    <section aria-labelledby="review-heading" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="review-heading">Преглед по задачи</h2>
        <div role="group" aria-label="Покажи задачите" className="flex flex-wrap gap-2">
          {filters.map(({ value, label }) => {
            const count = items.filter(({ outcome }) => matchesFilter(outcome, value)).length;
            return (
              <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}
                className={cn("inline-flex min-h-11 items-center gap-2 rounded-pill border px-4 text-label transition-colors duration-(--duration-fast) motion-reduce:transition-none",
                  filter === value ? "border-primary bg-surface-strong text-ink" : "border-border-control bg-canvas text-ink hover:bg-surface-soft")}>
                {label}<span className="tabular-nums text-muted">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="flex items-center gap-3 rounded-lg border border-dashed border-border-control bg-canvas p-4 text-muted"><ListFilter aria-hidden="true" className="size-5 shrink-0" />Няма задачи в този изглед.</p>
      ) : (
        <ol className="space-y-4">
          {visible.map(({ item, index, outcome }, shown) => <ReviewItem key={item.question.id} item={item} index={index} outcome={outcome}
            passages={startsPassageGroup(visible[shown - 1]?.item, item) ? passagesOf(item, passages) : []}
            passagesLabel={passageLabel(questions, index, { one: "задача", many: "задачи" })} />)}
        </ol>
      )}
    </section>
  );
}

function ReviewItem({ item, index, outcome, passages, passagesLabel }: { item: AttemptQuestionView; index: number; outcome: QuestionOutcome; passages: Passage[]; passagesLabel: string }) {
  const { Icon, className, edge } = outcomeStyle[outcome];
  const { question, answer, evaluation, feedback, related } = item;
  const headingId = `review-${question.id}`;

  return (
    <li aria-labelledby={headingId} className={cn("outcome-edge space-y-4 rounded-lg border border-hairline bg-canvas p-4 transition-opacity duration-(--duration-base) ease-standard starting:opacity-0 md:p-6", edge)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="number-badge">{index + 1}</span>
          <h3 id={headingId} className="text-title">Задача {index + 1}</h3>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {evaluation?.status === "scored" && (
            <span className="text-caption text-muted">{formatScore(evaluation.earnedPoints)} от {formatScore(evaluation.maximumPoints)} т.</span>
          )}
          <span className={`inline-flex items-center gap-2 rounded-pill bg-surface-soft px-3 py-1 text-label ${className}`}>
            <Icon aria-hidden="true" className="size-4" />{outcomeLabels[outcome]}
          </span>
        </div>
      </div>

      {passages.length > 0 && <PassagePanel defaultOpen={false} passages={passages} label={passagesLabel} />}

      {item.image && <ContentImageFigure image={item.image} />}

      {question.type === "multiple-choice" ? (
        <div className="space-y-3">
          <p className="whitespace-pre-wrap text-ink [overflow-wrap:anywhere]">{question.prompt}</p>
          <ul className="space-y-2">
            {question.options.map((option) => {
              const chosen = answer?.type === "multiple-choice" && answer.selectedOptionId === option.id;
              const correct = feedback && "correctOptionId" in feedback && feedback.correctOptionId === option.id;
              return (
                <li key={option.id} className={cn("flex flex-wrap items-start justify-between gap-2 rounded-md border px-4 py-3",
                  correct ? "border-success" : chosen ? "border-error" : "border-hairline")}>
                  <span className="[overflow-wrap:anywhere]">{option.text}</span>
                  <span className="flex flex-wrap gap-2 text-label">
                    {chosen && <span className={correct ? "text-success" : "text-error"}>Твоят отговор</span>}
                    {correct && <span className="inline-flex items-center gap-1 text-success"><CircleCheck aria-hidden="true" className="size-4" />Верен отговор</span>}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : question.type === "short-response" ? (
        <div className="space-y-2">
          <p className="whitespace-pre-wrap text-ink [overflow-wrap:anywhere]">{question.prompt}</p>
          <p><span className="text-muted">Твоят отговор: </span><span className="whitespace-pre-wrap [overflow-wrap:anywhere]">{answer && answer.type !== "multiple-choice" && answer.text ? answer.text : "—"}</span></p>
          {feedback && "acceptedAnswers" in feedback && feedback.acceptedAnswers && feedback.acceptedAnswers.length > 0 && (
            <p><span className="text-muted">{feedback.acceptedAnswers.length === 1 ? "Верен отговор: " : "Приемат се: "}</span>{feedback.acceptedAnswers.join(" · ")}</p>
          )}
        </div>
      ) : feedback && "referenceGuidance" in feedback ? (
        <WrittenSelfReview prompt={question.prompt} submittedText={answer && answer.type !== "multiple-choice" ? answer.text : ""}
          status={outcome === "ungraded" ? "ungraded" : "self-review"} referenceGuidance={feedback.referenceGuidance}
          rubric={feedback.rubric.map(({ id, description, indicativePoints }) => indicativePoints === undefined ? { id, description } : { id, description, indicativePoints })} />
      ) : (
        <p className="whitespace-pre-wrap text-ink [overflow-wrap:anywhere]">{question.prompt}</p>
      )}

      {feedback && "explanation" in feedback && feedback.explanation && (
        <div className="space-y-1 rounded-md bg-surface-soft p-4">
          <p className="inline-flex items-center gap-2 text-label text-ink"><Lightbulb aria-hidden="true" className="size-4 text-primary" />Обяснение</p>
          <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{feedback.explanation}</p>
        </div>
      )}

      {related && (related.works.length > 0 || related.lessons.length > 0) && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-2 text-label text-muted"><BookOpen aria-hidden="true" className="size-4" />Учи още:</span>
          {related.works.map((work) => <Link key={work.slug} href={`/literatura/${encodeURIComponent(work.slug)}`} className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">{work.title}</Link>)}
          {related.lessons.map((lesson) => <Link key={lesson.slug} href={`/balgarski-ezik/${encodeURIComponent(lesson.slug)}`} className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">{lesson.title}</Link>)}
        </div>
      )}
    </li>
  );
}
