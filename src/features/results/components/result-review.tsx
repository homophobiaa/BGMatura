"use client";

import Link from "next/link";

import type { AttemptQuestionView } from "@/features/attempts/attempt-view";
import { ContentImageFigure } from "@/features/images/components/content-image";
import { PassagePanel, passageLabel } from "@/features/passages/components/passage-panel";
import { passagesOf, startsPassageGroup, type Passage } from "@/features/passages/passage";
import { MultipleChoiceAnswer } from "@/features/questions/components/MultipleChoiceAnswer";
import { WrittenSelfReview } from "@/features/questions/components/WrittenSelfReview";
import { cn } from "@/lib/utils";
import { formatScore, matchesFilter, outcomeLabels, questionOutcome, type QuestionOutcome, type ReviewFilter } from "../outcome";
import { reviewAnchor } from "./result-summary";

/** The colour of each verdict; the words always say it too. */
const verdictColour: Record<QuestionOutcome, string> = {
  correct: "text-success", partial: "text-primary", incorrect: "text-primary", unanswered: "text-muted", "self-review": "text-pen", ungraded: "text-pen",
};

const filters: { value: ReviewFilter; label: string }[] = [
  { value: "all", label: "Всички" },
  { value: "mistakes", label: "Грешки" },
  { value: "unanswered", label: "Без отговор" },
  { value: "written", label: "Писмени" },
];

/**
 * Every task as it was captured when the exam started (the attempt's snapshot), with the student's answer,
 * the correct or reference answer where there is one, points, the explanation and where to study next. The full list is
 * closed, so 41 tasks stay an overview; a chosen filter shows its tasks open.
 */
export function ResultReview({ questions, passages, filter, onFilter }: {
  questions: readonly AttemptQuestionView[]; passages: readonly Passage[]; filter: ReviewFilter; onFilter: (filter: ReviewFilter) => void;
}) {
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
              <button key={value} type="button" aria-pressed={filter === value} onClick={() => onFilter(value)}
                className={cn("inline-flex min-h-11 items-center gap-2 rounded-pill border px-4 text-label transition-colors duration-(--duration-fast) motion-reduce:transition-none",
                  filter === value ? "border-primary bg-surface-strong text-ink" : "border-border-control bg-canvas text-ink hover:bg-surface-soft")}>
                {label}<span className="tabular-nums text-muted">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="text-body-lg">Няма задачи в този изглед.</p>
      ) : (
        <ol className="space-y-3">
          {visible.map(({ item, index, outcome }, shown) => <ReviewItem key={`${item.question.id}-${filter}`} item={item} open={filter !== "all"} index={index} outcome={outcome}
            passages={startsPassageGroup(visible[shown - 1]?.item, item) ? passagesOf(item, passages) : []}
            passagesLabel={passageLabel(questions, index, { one: "задача", many: "задачи" })} />)}
        </ol>
      )}
    </section>
  );
}

function ReviewItem({ item, open, index, outcome, passages, passagesLabel }: { item: AttemptQuestionView; open: boolean; index: number; outcome: QuestionOutcome; passages: Passage[]; passagesLabel: string }) {
  const { question, answer, evaluation, feedback, related } = item;
  const headingId = `review-${question.id}`;
  const text = answer && answer.type !== "multiple-choice" ? answer.text : "";
  const verdict = outcome === "correct" || outcome === "partial" || outcome === "incorrect";

  return (
    <li id={reviewAnchor(index)} aria-labelledby={headingId} className="scroll-mt-24 space-y-3">
      {passages.length > 0 && <PassagePanel defaultOpen={false} passages={passages} label={passagesLabel} />}
      <details open={open} className="result-task"><summary>
        <h3 id={headingId} className="shrink-0 font-hand text-note text-pen">Задача {index + 1}</h3>
        <span className="hidden min-w-0 flex-1 truncate sm:block">{question.prompt}</span>
        <span className={cn("ml-auto shrink-0 font-bold", verdictColour[outcome])}>{outcomeLabels[outcome]}</span>
      </summary><div className="notebook-sheet space-y-5">
        {item.image && <ContentImageFigure image={item.image} />}

        {question.type === "multiple-choice" ? (
          <MultipleChoiceAnswer question={question} selectedOptionId={answer?.type === "multiple-choice" ? answer.selectedOptionId : null} onSelect={() => undefined}
            {...(feedback && "correctOptionId" in feedback && feedback.correctOptionId ? { feedback: { correctOptionId: feedback.correctOptionId } } : { disabled: true })} />
        ) : question.type === "short-response" ? (
          <div className="space-y-2">
            <p className="max-w-reading whitespace-pre-line font-serif text-display-md text-ink [overflow-wrap:anywhere]">{question.prompt}</p>
            <p className="text-caption text-muted">Твоят отговор</p>
            <p className="whitespace-pre-wrap font-hand text-note text-pen [overflow-wrap:anywhere]">{text ? <span className={cn(outcome === "correct" && "marked-right", outcome === "incorrect" && "marked-wrong")}>{text}</span> : "—"}</p>
          </div>
        ) : feedback && "referenceGuidance" in feedback ? (
          <WrittenSelfReview prompt={question.prompt} submittedText={text}
            status={outcome === "ungraded" ? "ungraded" : "self-review"} referenceGuidance={feedback.referenceGuidance}
            rubric={feedback.rubric.map(({ id, description, indicativePoints }) => indicativePoints === undefined ? { id, description } : { id, description, indicativePoints })} />
        ) : (
          <p className="max-w-reading whitespace-pre-line font-serif text-display-md text-ink [overflow-wrap:anywhere]">{question.prompt}</p>
        )}

        <div className="max-w-reading space-y-2">
          <p className="flex flex-wrap items-baseline gap-x-3">
            <span className={cn("font-hand font-semibold leading-tight", verdict ? "text-[1.875rem]" : "text-note", verdictColour[outcome])}>{outcomeLabels[outcome]}</span>
            {evaluation?.status === "scored" && <span className="text-caption text-muted">{formatScore(evaluation.earnedPoints)} от {formatScore(evaluation.maximumPoints)} т.</span>}
          </p>
          {feedback && "acceptedAnswers" in feedback && feedback.acceptedAnswers && feedback.acceptedAnswers.length > 0 && (
            <p className="text-body-lg text-ink"><strong>{feedback.acceptedAnswers.length === 1 ? "Верен отговор: " : "Приемат се: "}</strong>{feedback.acceptedAnswers.join("; ")}</p>
          )}
          {feedback && "explanation" in feedback && feedback.explanation && <p className="whitespace-pre-wrap text-body-lg [overflow-wrap:anywhere]">{feedback.explanation}</p>}
        </div>

        {related && (related.works.length > 0 || related.lessons.length > 0) && (
          <p className="flex flex-wrap items-center gap-x-4">
            <span className="text-muted">Учи още:</span>
            {related.works.map((work) => <Link key={work.slug} href={`/literatura/${encodeURIComponent(work.slug)}`} className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">{work.title}</Link>)}
            {related.lessons.map((lesson) => <Link key={lesson.slug} href={`/balgarski-ezik/${encodeURIComponent(lesson.slug)}`} className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">{lesson.title}</Link>)}
          </p>
        )}
      </div></details>
    </li>
  );
}
