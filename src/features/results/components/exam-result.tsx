"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CalendarCheck, ListChecks, Timer } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Feedback } from "@/components/ui/feedback";
import { SaveProgressPrompt } from "@/features/account/components/save-progress-prompt";
import { readAttempt } from "@/features/attempts/attempt-client";
import type { AttemptView } from "@/features/attempts/attempt-view";
import { forgetActiveExam } from "@/features/exams/active-exam-record";
import { examAttemptPath, examCatalogPath, examResultPath } from "@/features/exams/exam-paths";
import { formatElapsed } from "../outcome";
import { ResultReview } from "./result-review";
import { ResultSummary } from "./result-summary";
import { RetryExam } from "./retry-exam";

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
    return (
      <div aria-busy="true" className="space-y-6">
        <p role="status" className="sr-only">Зареждане на резултата…</p>
        <div className="h-24 animate-pulse rounded-lg bg-surface-soft motion-reduce:animate-none" />
        <div className="h-64 animate-pulse rounded-lg bg-surface-card motion-reduce:animate-none" />
      </div>
    );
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

  const { view } = load;
  const completed = view.completedAt ? dateFormat.format(new Date(view.completedAt)) : null;
  const elapsed = formatElapsed(view.startedAt, view.completedAt);
  return (
    <div className="space-y-10 md:space-y-12">
      <header className="hero-panel space-y-4 p-6 md:p-10">
        <p className="inline-flex items-center gap-2 text-label text-primary">
          <span aria-hidden="true" className="size-2 rounded-pill bg-coral-decorative" />
          {view.mode === "EXAM" ? "Резултат от пробна матура" : "Резултат от упражнение"}
        </p>
        <h1 className="text-display-xl [overflow-wrap:anywhere]">{view.title}</h1>
        <ul aria-label="За опита" className="flex flex-wrap gap-3">
          {completed && <li className="inline-flex items-center gap-2 rounded-pill border border-hairline bg-canvas px-4 py-2 text-caption text-muted">
            <CalendarCheck aria-hidden="true" className="size-4 text-primary" />{view.state === "EXPIRED" ? "Приключена" : "Предадена"} на {completed}
          </li>}
          {elapsed && <li className="inline-flex items-center gap-2 rounded-pill border border-hairline bg-canvas px-4 py-2 text-caption text-muted">
            <Timer aria-hidden="true" className="size-4 text-primary" />Време за решаване: {elapsed}
          </li>}
          <li className="inline-flex items-center gap-2 rounded-pill border border-hairline bg-canvas px-4 py-2 text-caption text-muted">
            <ListChecks aria-hidden="true" className="size-4 text-primary" />{view.questions.length === 1 ? "1 задача" : `${view.questions.length} задачи`}
          </li>
        </ul>
        {view.state === "EXPIRED" && <Feedback tone="warning">Времето изтече{completed ? ` на ${completed}` : ""}. Отчетени са последните запазени отговори.</Feedback>}
      </header>

      {view.result
        ? <ResultSummary result={view.result} total={view.questions.length} />
        : <Feedback>Обобщението още не е готово. Презареди страницата след малко.</Feedback>}

      <SaveProgressPrompt attemptId={view.id} returnTo={examResultPath(view.id)} />

      <ResultReview questions={view.questions} passages={view.passages} />

      {view.mode === "EXAM" && view.examId ? <RetryExam examId={view.examId} /> : (
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="secondary"><Link href={examCatalogPath}>Пробни матури</Link></Button>
          <Button asChild variant="secondary"><Link href="/testove">Упражнения по теми</Link></Button>
        </div>
      )}
    </div>
  );
}
