"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";

import { Button } from "@/components/ui/button";
import { Feedback } from "@/components/ui/feedback";
import { SaveProgressPrompt } from "@/features/account/components/save-progress-prompt";
import type { AttemptView } from "@/features/attempts/attempt-view";
import { examResultPath } from "@/features/exams/exam-paths";
import { countTasks } from "@/features/exams/exam-presentation";
import { SunriseLandscape } from "@/features/scenes/components/sunrise-landscape";
import { formatElapsed, type ReviewFilter } from "../outcome";
import { ResultReview } from "./result-review";
import { ResultSummary, reviewAnchor } from "./result-summary";
import { RetryExam } from "./retry-exam";
import { TopicResults } from "./topic-results";

const dateFormat = new Intl.DateTimeFormat("bg-BG", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Sofia" });

/** The valley, the name of the exam, and the paper in front of them. */
export function ResultFrame({ share, title, children }: { share: number; title: string | null; children: ReactNode }) {
  return <div>
    <SunriseLandscape share={share} className="result-landscape" />
    <div className="result-paper">
      <h1 className="text-display-lg [overflow-wrap:anywhere] md:text-display-xl">{title}</h1>
      {children}
    </div>
  </div>;
}

/**
 * A finished exam or practice: right after the exam, and later from the student's history (`saved`), where it is
 * already kept and leads back to the list.
 */
export function FinishedResult({ view, saved = false }: { view: AttemptView; saved?: boolean }) {
  const [filter, setFilter] = useState<ReviewFilter>("all");
  const { result } = view;
  // The box of a task leads to it: the task must be in the list, and open, before the browser goes there.
  function openTask(index: number) {
    flushSync(() => setFilter("all"));
    const task = document.getElementById(reviewAnchor(index))?.querySelector("details.result-task");
    if (task instanceof HTMLDetailsElement) task.open = true;
  }
  const earned = result && result.objectiveMaximumPoints > 0 ? result.earnedPoints / result.objectiveMaximumPoints : 0;
  // The sun starts at the horizon and then climbs as high as the result.
  const [share, setShare] = useState(0);
  useEffect(() => {
    const sunrise = requestAnimationFrame(() => requestAnimationFrame(() => setShare(earned)));
    return () => cancelAnimationFrame(sunrise);
  }, [earned]);

  const completed = view.completedAt ? dateFormat.format(new Date(view.completedAt)) : null;
  const elapsed = formatElapsed(view.startedAt, view.completedAt);
  const facts = [
    completed && `${view.mode === "PRACTICE" ? "Завършено" : view.state === "EXPIRED" ? "Приключена" : "Предадена"} на ${completed}`,
    elapsed && `Време за решаване: ${elapsed}`,
    countTasks(view.questions.length),
  ].filter((fact) => fact !== null);

  return <ResultFrame share={share} title={view.title}>
    <div className="space-y-12 md:space-y-16">
      <div className="notebook-sheet space-y-6">
        <ul aria-label="За опита" className="flex flex-wrap gap-x-5 text-caption text-muted">{facts.map((fact) => <li key={fact}>{fact}</li>)}</ul>
        {view.state === "EXPIRED" && <Feedback tone="warning">Времето изтече{completed ? ` на ${completed}` : ""}. Отчетени са последните запазени отговори.</Feedback>}
        {result
          ? <ResultSummary result={result} questions={view.questions} parts={view.configuration?.parts ?? []} onOpenTask={openTask} />
          : <Feedback>Обобщението още не е готово. Презареди страницата след малко.</Feedback>}
      </div>

      <TopicResults questions={view.questions} />

      {!saved && <SaveProgressPrompt attemptId={view.id} returnTo={examResultPath(view.id)} />}

      <ResultReview questions={view.questions} passages={view.passages} filter={filter} onFilter={setFilter} />

      {view.mode === "EXAM" && view.examId && <RetryExam examId={view.examId} />}
      {saved && <Button asChild variant="secondary"><Link href="/istoriya">Назад към историята</Link></Button>}
    </div>
  </ResultFrame>;
}
