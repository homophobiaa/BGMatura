"use client";

import Link from "next/link";
import { BookOpen } from "lucide-react";

import { ContentImageFigure } from "@/features/images/components/content-image";
import { PassagePanel, passageLabel } from "@/features/passages/components/passage-panel";
import { passagesOf, startsPassageGroup } from "@/features/passages/passage";
import { PenSign } from "@/features/questions/components/pen-sign";

import { Button } from "@/components/ui/button";

import { formatPoints, type AttemptQuestionView, type AttemptResultView, type AttemptView } from "../attempt-view";
import { AnsweredQuestion, OutcomeLine } from "./question-feedback";
import { StartPracticeButton } from "./start-practice-button";

const isGraded = (type: string) => type === "multiple-choice" || type === "short-response";

/** One sentence about the result: what to do now, never a judgement of the student. */
function advice(result: AttemptResultView, gradedCount: number): string {
  if (gradedCount === 0) return "Сравни отговорите си с насоките по-долу.";
  if (result.correct === gradedCount) return "Всичко е вярно. Можеш да продължиш с друга тема.";
  if (result.incorrect > 0) return "Прочети обясненията и опитай пак само въпросите, които си сгрешил.";
  return "Довърши въпросите без отговор в ново упражнение.";
}

/** Lessons and works behind the questions, those behind the mistakes first, at most five. */
function furtherStudy(questions: readonly AttemptQuestionView[]): { href: string; title: string }[] {
  const mistakesFirst = [...questions].sort((a, b) => Number(b.correct === false) - Number(a.correct === false));
  const links = new Map<string, string>();
  for (const { related } of mistakesFirst) {
    for (const lesson of related?.lessons ?? []) links.set(`/balgarski-ezik/${encodeURIComponent(lesson.slug)}`, lesson.title);
    for (const work of related?.works ?? []) links.set(`/literatura/${encodeURIComponent(work.slug)}`, work.title);
  }
  return [...links].slice(0, 5).map(([href, title]) => ({ href, title }));
}

/** The stamp a teacher puts on faultless work. The sentence beside it says the same. */
function Stamp() {
  return <svg aria-hidden="true" viewBox="0 0 130 130" className="pen-sign practice-stamp text-primary">
    <circle cx="65" cy="65" r="56" /><circle cx="65" cy="65" r="47" style={{ strokeWidth: 2 }} /><path d="M40 66L58 84L92 44" style={{ strokeWidth: 9 }} />
  </svg>;
}

/**
 * The finished practice session, on the same sheet as the questions. Points cover only automatically scored
 * questions; written and ungraded answers are counted separately and never get a number.
 */
export function PracticeSummary({ view }: { view: AttemptView }) {
  const result = view.result;
  const gradedCount = view.questions.filter(({ question }) => isGraded(question.type)).length;
  const faultless = result !== null && gradedCount > 0 && result.correct === gradedCount;
  const study = furtherStudy(view.questions);
  const hasMistakes = result !== null && result.incorrect > 0;

  return <div className="mx-auto mt-3 max-w-[46rem] space-y-12 md:mt-4">
    <section aria-labelledby="summary-heading" className="notebook-sheet space-y-5">
      <div className="space-y-2">
        <p className="font-hand text-note text-pen">Упражнението е завършено</p>
        <h2 id="summary-heading" className="text-display-xl md:text-[3.25rem]">{result && gradedCount > 0 ? `${result.correct} от ${gradedCount} верни` : "Готово"}</h2>
        {result && <p className="max-w-[34rem] text-body-lg text-ink">{advice(result, gradedCount)}</p>}
      </div>

      {result && <>
        {gradedCount > 0 && <ol aria-label="Как мина" className="flex flex-wrap gap-2">{view.questions.map((item, index) => isGraded(item.question.type) && <li key={item.question.id}>
          <a href={`#vapros-${index + 1}`} className="question-box" aria-label={`Въпрос ${index + 1}, ${item.correct === true ? "вярно" : item.correct === false ? "грешно" : "без отговор"}`}>
            {typeof item.correct === "boolean" ? <PenSign right={item.correct} className={item.correct ? "size-7 text-success" : "size-7 text-primary"} /> : index + 1}
          </a>
        </li>)}</ol>}
        <div className="space-y-1 text-caption text-muted">
          {result.objectiveMaximumPoints > 0 && <p>Точки от автоматично оценените въпроси: {formatPoints(result.earnedPoints)} от {formatPoints(result.objectiveMaximumPoints)}</p>}
          {result.unanswered > 0 && <p>Без отговор: {result.unanswered}. Броят се в максимума на точките.</p>}
          {(result.selfReview > 0 || result.ungraded > 0) && <p>Писмените отговори не получават точки от системата. Сравни ги с насоките по-долу.</p>}
        </div>
      </>}

      <div className="flex flex-wrap items-start gap-3">
        {hasMistakes && <StartPracticeButton from={{ mistakesOf: view.id }} label="Повтори само сгрешените" />}
        {view.topicId
          ? <StartPracticeButton from={{ topicIds: [view.topicId] }} label="Ново упражнение по темата" variant={hasMistakes ? "secondary" : "default"} />
          : <Button asChild variant={hasMistakes ? "secondary" : "default"}><Link href="/testove">Избери ново упражнение</Link></Button>}
      </div>
      {faultless && <Stamp />}
    </section>

    <section aria-labelledby="next-heading" className="space-y-4">
      <h2 id="next-heading" className="text-display-md">Какво следва</h2>
      <ul className="border-t border-hairline">
        {study.map(({ href, title }) => <li key={href} className="border-b border-hairline">
          <Link href={href} className="flex min-h-14 items-center gap-3 py-2 text-body-lg text-primary underline underline-offset-4">
            <BookOpen aria-hidden="true" className="size-5 shrink-0" />{title}
          </Link>
        </li>)}
        <li className="border-b border-hairline"><Link href="/testove" className="flex min-h-14 items-center py-2 text-body-lg text-primary underline underline-offset-4">Избери какво да упражниш</Link></li>
      </ul>
      <p className="text-caption text-muted">Този резултат остава достъпен на това устройство чрез адреса на страницата.</p>
    </section>

    <section aria-labelledby="review-heading" className="space-y-6">
      <h2 id="review-heading">Преглед на въпросите</h2>
      <ol className="space-y-6">
        {view.questions.map((item, index) => <li key={item.question.id} id={`vapros-${index + 1}`} className="scroll-mt-6 space-y-3">
          {startsPassageGroup(view.questions[index - 1], item) && <PassagePanel defaultOpen={false} passages={passagesOf(item, view.passages)} label={passageLabel(view.questions, index, { one: "въпрос", many: "въпроси" })} />}
          <div className="notebook-sheet space-y-4">
            <p className="font-hand text-note text-pen">Въпрос {index + 1}</p>
            {item.image && <ContentImageFigure image={item.image} />}
            {item.answer
              ? <AnsweredQuestion item={item} />
              : <><p className="max-w-reading whitespace-pre-line font-serif text-display-md text-ink [overflow-wrap:anywhere]">{item.question.prompt}</p><OutcomeLine item={item} /></>}
          </div>
        </li>)}
      </ol>
    </section>
  </div>;
}
