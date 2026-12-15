"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Feedback } from "@/components/ui/feedback";
import { finishAttempt, readAttempt, saveAttemptPosition } from "@/features/attempts/attempt-client";
import type { AttemptView } from "@/features/attempts/attempt-view";
import { MultipleChoiceAnswer } from "@/features/questions/components/MultipleChoiceAnswer";
import { QuestionNavigator } from "@/features/questions/components/QuestionNavigator";
import { WrittenAnswer } from "@/features/questions/components/WrittenAnswer";
import { forgetActiveExam, rememberActiveExam } from "../active-exam-record";
import { draftHasAnswer, overallSaveStatus, unsavedDraftsKey } from "../exam-drafts";
import { examCatalogPath, examResultPath } from "../exam-paths";
import { ExamCountdown } from "./ExamCountdown";
import { AnswerSaveState, OverallSaveIndicator } from "./save-indicator";
import { SubmissionReview, type SubmissionStatus } from "./SubmissionReview";
import { useExamAutosave } from "./use-exam-autosave";
import { useLeaveWarning } from "./use-leave-warning";

type Load =
  | { readonly phase: "loading" }
  | { readonly phase: "unavailable"; readonly message: string }
  | { readonly phase: "active"; readonly view: AttemptView };

const questionTypeLabels = {
  "multiple-choice": "Избор на отговор",
  "short-response": "Кратък отговор",
  "extended-response": "Свободен отговор",
  "argumentative-writing": "Писмен текст",
} as const;

/**
 * The timed exam. It loads the attempt owned by this browser (the cookie travels with the request), sends
 * the student to the result once the server has finished it, and otherwise shows the workspace. Only
 * public question data reaches this page while the exam is active.
 */
export function ExamWorkspace({ attemptId }: { attemptId: string }) {
  const router = useRouter();
  const [load, setLoad] = useState<Load>({ phase: "loading" });

  useEffect(() => {
    let cancelled = false;
    void readAttempt(attemptId).then((result) => {
      if (cancelled) return;
      if (!result.ok) {
        setLoad({ phase: "unavailable", message: result.status === 404
          ? "Тази матура не е достъпна в този браузър. Опитите се пазят в браузъра, в който са започнати, до 30 дни."
          : result.message });
        return;
      }
      if (result.value.mode !== "EXAM") { setLoad({ phase: "unavailable", message: "Този опит не е пробна матура." }); return; }
      if (result.value.state !== "ACTIVE") { forgetActiveExam(attemptId); router.replace(examResultPath(attemptId)); return; }
      setLoad({ phase: "active", view: result.value });
    });
    return () => { cancelled = true; };
  }, [attemptId, router]);

  if (load.phase === "loading") return <WorkspaceSkeleton />;
  if (load.phase === "unavailable") {
    return (
      <div className="max-w-reading space-y-6">
        <h1>Матурата не е достъпна</h1>
        <Feedback tone="error">{load.message}</Feedback>
        <div className="flex flex-wrap gap-3">
          <Button asChild><Link href={examCatalogPath}>Започни нова матура</Link></Button>
          <Button asChild variant="secondary"><Link href="/istoriya">Моята история</Link></Button>
        </div>
      </div>
    );
  }
  return <ActiveExam key={load.view.id} initialView={load.view} />;
}

function WorkspaceSkeleton() {
  return (
    <div aria-busy="true" className="space-y-6">
      <p role="status" className="sr-only">Зареждане на матурата…</p>
      <div className="h-16 animate-pulse rounded-lg bg-surface-soft motion-reduce:animate-none" />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="h-80 animate-pulse rounded-lg bg-surface-card motion-reduce:animate-none" />
        <div className="h-60 animate-pulse rounded-lg bg-surface-soft motion-reduce:animate-none" />
      </div>
    </div>
  );
}

function ActiveExam({ initialView }: { initialView: AttemptView }) {
  const router = useRouter();
  const attemptId = initialView.id;
  const questions = initialView.questions;
  const [clock, setClock] = useState({ deadline: initialView.deadline, serverNow: initialView.serverNow });
  const [position, setPosition] = useState(Math.min(initialView.position, Math.max(questions.length - 1, 0)));
  const [direction, setDirection] = useState<"next" | "previous">("next");
  const [reviewing, setReviewing] = useState(false);
  const [submission, setSubmission] = useState<SubmissionStatus>({ phase: "reviewing" });
  const [closing, setClosing] = useState<null | "expired" | "submitting">(null);
  const serverPosition = useRef(initialView.position);
  const finishing = useRef(false);
  const questionHeading = useRef<HTMLHeadingElement>(null);

  const finishAndShowResult = useCallback(async (reason: "expired" | "submitted") => {
    if (finishing.current) return;
    finishing.current = true;
    if (reason === "expired") setClosing("expired");
    const result = await finishAttempt(attemptId);
    if (result.ok) {
      forgetActiveExam(attemptId);
      try { window.sessionStorage.removeItem(unsavedDraftsKey(attemptId)); } catch { /* nothing to clean */ }
      router.replace(examResultPath(attemptId));
      return;
    }
    finishing.current = false;
    setClosing(null);
    setSubmission({ phase: "failed", message: `${result.message} Отговорите ти са запазени, можеш да опиташ отново.` });
    setReviewing(true);
  }, [attemptId, router]);

  const { entries, setDraft, retry, flushAll, restoredCount } = useExamAutosave({
    attemptId, questions, onClosed: () => { void finishAndShowResult("expired"); },
  });

  const statuses = Object.values(entries).map((entry) => entry.status);
  const overall = overallSaveStatus(statuses);
  useLeaveWarning(overall !== "saved" && closing === null);

  useEffect(() => {
    if (initialView.deadline) rememberActiveExam({ attemptId, title: initialView.title, deadline: initialView.deadline });
  }, [attemptId, initialView.deadline, initialView.title]);

  const resync = useCallback(() => {
    void readAttempt(attemptId).then((result) => {
      if (!result.ok) return;
      if (result.value.state !== "ACTIVE") { forgetActiveExam(attemptId); router.replace(examResultPath(attemptId)); return; }
      setClock({ deadline: result.value.deadline, serverNow: result.value.serverNow });
    });
  }, [attemptId, router]);

  function navigate(index: number) {
    if (index < 0 || index >= questions.length) return;
    setDirection(index >= position ? "next" : "previous");
    setPosition(index);
    setReviewing(false);
    questionHeading.current?.focus();
    // Remembering the position is a convenience after a refresh; a failure must not interrupt the exam.
    const expected = serverPosition.current;
    void saveAttemptPosition(attemptId, index, expected).then((result) => { if (result.ok) serverPosition.current = result.value.position; });
  }

  async function confirmSubmission() {
    setSubmission({ phase: "submitting" });
    setClosing("submitting");
    const allSaved = await flushAll();
    if (!allSaved) {
      setClosing(null);
      setSubmission({ phase: "failed", message: "Някои отговори не се запазиха. Провери връзката и опитай отново; иначе ще се предадат последните запазени версии." });
      return;
    }
    await finishAndShowResult("submitted");
  }

  const answeredFlags = questions.map((item) => draftHasAnswer(item.question, entries[item.question.id]?.draft ?? ""));
  const unansweredIndexes = answeredFlags.flatMap((answered, index) => answered ? [] : [index]);
  const current = questions[position];
  const entry = current ? entries[current.question.id] : undefined;

  return (
    <div className="space-y-6 md:space-y-8">
      <header className="sticky top-0 z-20 -mx-4 border-b border-hairline bg-canvas/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-canvas/85">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <div className="min-w-0">
            <p className="text-label text-primary">Пробна матура</p>
            <h1 className="truncate text-title font-semibold">{initialView.title}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
            {clock.deadline && <ExamCountdown deadline={clock.deadline} serverNow={clock.serverNow} onExpire={() => { void finishAndShowResult("expired"); }} onResync={resync} />}
            <OverallSaveIndicator status={overall} />
          </div>
        </div>
      </header>

      {closing === "expired" && <Feedback tone="warning">Времето изтече. Предаваме последните запазени отговори…</Feedback>}
      {restoredCount > 0 && (
        <Feedback tone="warning">
          {restoredCount === 1 ? "Възстановихме 1 отговор" : `Възстановихме ${restoredCount} отговора`}, които не бяха запазени преди презареждането. Запазваме ги сега.
        </Feedback>
      )}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <div className="min-w-0 space-y-6">
          {reviewing ? (
            <section aria-labelledby="submit-heading" className="space-y-6 rounded-lg bg-surface-card p-4 transition-opacity duration-(--duration-base) ease-standard starting:opacity-0 md:p-8">
              <h2 id="submit-heading" ref={questionHeading} tabIndex={-1} className="text-display-md">Предаване на матурата</h2>
              <SubmissionReview total={questions.length} unansweredIndexes={unansweredIndexes} status={submission}
                onConfirm={() => { void confirmSubmission(); }} onGoToQuestion={navigate} />
              {submission.phase !== "submitting" && (
                <Button type="button" variant="secondary" onClick={() => { setReviewing(false); setSubmission({ phase: "reviewing" }); }}>Обратно към задачите</Button>
              )}
            </section>
          ) : current && entry ? (
            <section aria-labelledby="question-heading" className="rounded-lg bg-surface-card p-4 md:p-8">
              {/* Keyed by question: a calm entrance of at most `base` and `sm` in the direction of travel (DESIGN.md §10.1 focus tier). */}
              <div key={current.question.id} className={`space-y-6 transition-[opacity,translate] duration-(--duration-base) ease-enter starting:opacity-0 ${direction === "next" ? "starting:translate-x-(--motion-distance-sm)" : "starting:-translate-x-(--motion-distance-sm)"}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 id="question-heading" ref={questionHeading} tabIndex={-1} className="text-display-md">Задача {position + 1}</h2>
                  <span className="rounded-pill bg-canvas px-3 py-1 text-label text-ink">{questionTypeLabels[current.question.type]}</span>
                </div>
                {current.question.type === "multiple-choice" ? (
                  <MultipleChoiceAnswer question={current.question} selectedOptionId={entry.draft === "" ? null : entry.draft}
                    onSelect={(optionId) => setDraft(current.question.id, optionId)} disabled={closing !== null} />
                ) : (
                  <WrittenAnswer question={current.question} value={entry.draft}
                    onChange={(value) => setDraft(current.question.id, value)} disabled={closing !== null} />
                )}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <AnswerSaveState status={entry.status} savedAt={entry.savedAt} error={entry.error} onRetry={() => { void retry(current.question.id); }} />
                  {current.question.type === "multiple-choice" && entry.draft !== "" && closing === null && (
                    <button type="button" onClick={() => setDraft(current.question.id, "")} className="inline-flex min-h-11 items-center text-label text-primary underline underline-offset-4">Изчисти избора</button>
                  )}
                </div>
              </div>
            </section>
          ) : (
            <Feedback tone="error">Матурата няма задачи.</Feedback>
          )}
        </div>

        <aside aria-label="Задачи и предаване" className="space-y-6 rounded-lg bg-surface-soft p-4 md:p-6 lg:sticky lg:top-28">
          <QuestionNavigator items={questions.map((item, index) => ({ id: item.question.id, answered: answeredFlags[index] ?? false }))}
            currentIndex={reviewing ? -1 : position} onNavigate={navigate} />
          <div className="space-y-3 border-t border-hairline pt-6">
            <Button type="button" className="w-full" disabled={closing !== null || reviewing}
              onClick={() => { setSubmission({ phase: "reviewing" }); setReviewing(true); requestAnimationFrame(() => questionHeading.current?.focus()); }}>
              <Send aria-hidden="true" />
              Предай матурата
            </Button>
            <p className="text-caption text-muted">Преди да предадеш, ще видиш кои задачи са без отговор и ще потвърдиш.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
