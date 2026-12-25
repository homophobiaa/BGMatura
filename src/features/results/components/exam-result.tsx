"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";

import { Button } from "@/components/ui/button";
import { Feedback } from "@/components/ui/feedback";
import { SaveProgressPrompt } from "@/features/account/components/save-progress-prompt";
import { readAttempt } from "@/features/attempts/attempt-client";
import type { AttemptView } from "@/features/attempts/attempt-view";
import { forgetActiveExam } from "@/features/exams/active-exam-record";
import { countTasks } from "@/features/exams/exam-presentation";
import { examAttemptPath, examCatalogPath, examResultPath } from "@/features/exams/exam-paths";
import { SunriseLandscape } from "@/features/scenes/components/sunrise-landscape";
import { formatElapsed, type ReviewFilter } from "../outcome";
import { ResultReview } from "./result-review";
import { ResultSummary, reviewAnchor } from "./result-summary";
import { RetryExam } from "./retry-exam";
import { TopicResults } from "./topic-results";

type Load =
  | { readonly phase: "loading" }
  | { readonly phase: "unavailable"; readonly message: string }
  | { readonly phase: "ready"; readonly view: AttemptView };

const dateFormat = new Intl.DateTimeFormat("bg-BG", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Sofia" });

/**
 * The result of a finished exam, read through the attempt API with this browser's cookie. An attempt
 * still in progress goes back to the exam; one that is not reachable from this browser says why.
 */
export function ExamResult({ attemptId }: { attemptId: string }) {
  const router = useRouter();
  const [load, setLoad] = useState<Load>({ phase: "loading" });

  useEffect(() => {
    let cancelled = false;
    void readAttempt(attemptId).then((result) => {
      if (cancelled) return;
      if (!result.ok) {
        setLoad({ phase: "unavailable", message: result.status === 404
          ? "Резултатът не е достъпен от този браузър. Той се пази в браузъра, в който е решена матурата, до 30 дни. Ако си бил влязъл в профила си, ще го намериш в „Моята история“."
          : result.message });
        return;
      }
      if (result.value.state === "ACTIVE") { router.replace(examAttemptPath(attemptId)); return; }
      forgetActiveExam(attemptId);
      setLoad({ phase: "ready", view: result.value });
    });
    return () => { cancelled = true; };
  }, [attemptId, router]);

  if (load.phase === "loading") {
    return <ResultFrame share={0} title={null}>
      <div aria-busy="true"><p role="status" className="sr-only">Зареждане на резултата…</p><div aria-hidden="true" className="notebook-sheet min-h-96" /></div>
    </ResultFrame>;
  }
  if (load.phase === "unavailable") {
    return (
      <div className="hero-panel max-w-reading space-y-6 p-6 md:p-10">
        <h1>Резултатът не е достъпен</h1>
        <Feedback tone="error">{load.message}</Feedback>
        <div className="flex flex-wrap gap-3">
          <Button asChild><Link href="/istoriya">Моята история</Link></Button>
          <Button asChild variant="secondary"><Link href={examCatalogPath}>Пробни матури</Link></Button>
        </div>
      </div>
    );
  }

  return <FinishedResult view={load.view} />;
}

/** The valley, the name of the exam, and the paper in front of them. */
function ResultFrame({ share, title, children }: { share: number; title: string | null; children: ReactNode }) {
  return <div>
    <SunriseLandscape share={share} className="result-landscape" />
    <div className="result-paper">
      <h1 className="text-display-lg [overflow-wrap:anywhere] md:text-display-xl">{title}</h1>
      {children}
    </div>
  </div>;
}

function FinishedResult({ view }: { view: AttemptView }) {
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
    completed && `${view.state === "EXPIRED" ? "Приключена" : "Предадена"} на ${completed}`,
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

      <SaveProgressPrompt attemptId={view.id} returnTo={examResultPath(view.id)} />

      <ResultReview questions={view.questions} passages={view.passages} filter={filter} onFilter={setFilter} />

      {view.mode === "EXAM" && view.examId ? <RetryExam examId={view.examId} /> : (
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="secondary"><Link href={examCatalogPath}>Пробни матури</Link></Button>
          <Button asChild variant="secondary"><Link href="/testove">Упражнения по теми</Link></Button>
        </div>
      )}
    </div>
  </ResultFrame>;
}
