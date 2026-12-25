"use client";

import Link from "next/link";
import { BookOpen, CircleCheck, CircleMinus, CircleX, Clock, PenLine, type LucideIcon } from "lucide-react";

import { CelebrationSparks } from "@/components/celebration-sparks";
import { CountUp } from "@/components/count-up";
import { ProgressRing } from "@/components/progress-ring";
import { ContentImageFigure } from "@/features/images/components/content-image";
import { PassagePanel, passageLabel } from "@/features/passages/components/passage-panel";
import { passagesOf, startsPassageGroup } from "@/features/passages/passage";
import { formatPoints, questionOutcome, type AttemptResultView, type AttemptView } from "../attempt-view";
import { AnsweredQuestion, OutcomeLine } from "./question-feedback";
import { StartPracticeButton } from "./start-practice-button";

/**
 * The finished practice session. Points cover only automatically scored questions;
 * written and ungraded answers are counted separately and never get a number.
 */
export function PracticeSummary({ view, topicId, lessons }: { view: AttemptView; topicId: string; lessons: { title: string; slug: string }[] }) {
  const result = view.result;
  const hasObjective = result !== null && result.objectiveMaximumPoints > 0;
  return <div className="space-y-10">
    <header className="hero-panel space-y-2 p-6 md:p-10">
      <p className="inline-flex items-center gap-2 text-label text-primary">
        <span aria-hidden="true" className="size-2 rounded-pill bg-coral-decorative" />Упражнението е завършено
      </p>
      <h1 className="[overflow-wrap:anywhere]">{view.title}</h1>
    </header>

    {result && <section aria-labelledby="summary-heading" className="assessment-panel grid gap-8 p-4 md:grid-cols-[auto_minmax(0,1fr)] md:items-center md:p-8">
      {/* Pictures the points written beside it; without automatic points there is nothing to picture. */}
      <ProgressRing share={hasObjective ? result.earnedPoints / result.objectiveMaximumPoints : 0} className="size-32 md:size-40" arcClassName="result-ring-arc">
        {hasObjective && <CelebrationSparks share={result.earnedPoints / result.objectiveMaximumPoints} />}
        {hasObjective
          ? <span aria-hidden="true" className="font-serif text-ink"><span className="text-display-lg tabular-nums">{formatPoints(result.earnedPoints)}</span><span className="text-title text-muted"> / {formatPoints(result.objectiveMaximumPoints)}</span></span>
          : <PenLine aria-hidden="true" className="size-8 text-primary" />}
      </ProgressRing>
      <div className="min-w-0 space-y-4">
        <h2 id="summary-heading" className="text-display-md">Резултат</h2>
        {hasObjective
          ? <p className="text-body-lg">Точки от автоматично оценените въпроси: <strong>{formatPoints(result.earnedPoints)} от {formatPoints(result.objectiveMaximumPoints)}</strong></p>
          : <p>В това упражнение няма автоматично оценени въпроси.</p>}
        <dl className="enter-stagger grid gap-2 sm:grid-cols-2 xl:grid-cols-3 [--enter-start:200ms]">
          {summaryCounts.map(({ key, label, Icon, className }) => <div key={key} className="outcome-tile">
            <span aria-hidden="true" className={`outcome-tile-icon ${className}`}><Icon className="size-5" /></span>
            <dt className="flex-1 text-caption text-muted">{label}</dt>
            <dd className="font-serif text-display-md tabular-nums text-ink"><CountUp value={result[key]} /></dd>
          </div>)}
        </dl>
        {(result.selfReview > 0 || result.ungraded > 0) && <p className="text-caption text-muted">Писмените отговори не получават точки от системата. Сравни ги с насоките по-долу.</p>}
        {result.unanswered > 0 && <p className="text-caption text-muted">Въпросите без отговор се броят в максимума на точките.</p>}
      </div>
    </section>}

    <section aria-labelledby="next-heading" className="space-y-4 rounded-2xl border border-hairline bg-surface-soft p-4 md:p-6">
      <h2 id="next-heading" className="text-title">Какво следва</h2>
      {lessons.length > 0 && <div className="space-y-2">
        <p>Прочети уроците по темата:</p>
        <ul className="grid gap-2 sm:grid-cols-2">{lessons.map((lesson) => <li key={lesson.slug}>
          <Link href={`/balgarski-ezik/${encodeURIComponent(lesson.slug)}`} className="flex min-h-11 items-center gap-3 rounded-lg border border-hairline bg-canvas px-3 py-2 text-primary underline underline-offset-4 transition-colors duration-(--duration-fast) ease-standard hover:border-border-control hover:bg-surface-card motion-reduce:transition-none">
            <BookOpen aria-hidden="true" className="size-5 shrink-0" />{lesson.title}
          </Link>
        </li>)}</ul>
      </div>}
      <div className="flex flex-wrap items-start gap-3">
        <StartPracticeButton topicId={topicId} label="Ново упражнение по темата" />
        <Link href="/testove" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Към всички теми</Link>
      </div>
      <p className="text-caption text-muted">Новото упражнение е отделен опит. Този резултат остава достъпен на това устройство чрез адреса на страницата.</p>
    </section>

    <section aria-labelledby="review-heading" className="space-y-4">
      <h2 id="review-heading">Преглед на въпросите</h2>
      <ol className="space-y-4">
        {view.questions.map((item, index) => <li key={item.question.id} className={`outcome-edge space-y-3 rounded-lg border border-hairline bg-canvas p-4 md:p-6 ${edgeByOutcome[questionOutcome(item)]}`}>
          {startsPassageGroup(view.questions[index - 1], item) && <PassagePanel defaultOpen={false} passages={passagesOf(item, view.passages)} label={passageLabel(view.questions, index, { one: "въпрос", many: "въпроси" })} />}
          <div className="flex items-center gap-3">
            <span aria-hidden="true" className="number-badge">{index + 1}</span>
            <p className="text-label">Въпрос {index + 1}</p>
          </div>
          {item.image && <ContentImageFigure image={item.image} />}
          {item.answer
            ? <AnsweredQuestion item={item} />
            : <><p className="max-w-reading whitespace-pre-line font-serif text-body-lg text-ink">{item.question.prompt}</p><OutcomeLine item={item} /></>}
        </li>)}
      </ol>
    </section>
  </div>;
}

/** Every count is a word and an icon; the tint only repeats them. */
const summaryCounts = [
  { key: "correct", label: "Верни", Icon: CircleCheck, className: "text-success" },
  { key: "incorrect", label: "Грешни", Icon: CircleX, className: "text-error" },
  { key: "selfReview", label: "За самооценка", Icon: PenLine, className: "text-primary" },
  { key: "ungraded", label: "Без автоматична оценка", Icon: Clock, className: "text-muted" },
  { key: "unanswered", label: "Без отговор", Icon: CircleMinus, className: "text-muted" },
] as const satisfies readonly { key: keyof AttemptResultView; label: string; Icon: LucideIcon; className: string }[];

/** The coloured start edge of a reviewed question; the outcome line inside says it in words. */
const edgeByOutcome: Record<ReturnType<typeof questionOutcome>, string> = {
  correct: "border-s-success",
  incorrect: "border-s-error",
  "self-review": "border-s-coral-decorative",
  ungraded: "border-s-border-control",
  unanswered: "border-s-border-control",
};
