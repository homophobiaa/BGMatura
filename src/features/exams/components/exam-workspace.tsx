"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ListChecks, PenLine, Send, TextCursorInput, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Feedback } from "@/components/ui/feedback";
import { finishAttempt, readAttempt, saveAttemptPosition } from "@/features/attempts/attempt-client";
import type { AttemptView } from "@/features/attempts/attempt-view";
import { ContentImageFigure } from "@/features/images/components/content-image";
import { QuestionBesidePassages } from "@/features/passages/components/passage-panel";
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

const questionTypes = {
  "multiple-choice": { label: "Избор на отговор", Icon: ListChecks },
  "short-response": { label: "Кратък отговор", Icon: TextCursorInput },
  "extended-response": { label: "Свободен отговор", Icon: PenLine },
  "argumentative-writing": { label: "Писмен текст", Icon: PenLine },
} as const satisfies Record<string, { label: string; Icon: LucideIcon }>;

/** The kind of task, in words with an icon beside them. */
function QuestionTypeBadge({ type }: { type: keyof typeof questionTypes }) {
  const { label, Icon } = questionTypes[type];
  return <span className="inline-flex items-center gap-2 rounded-pill border border-hairline bg-canvas px-3 py-1 text-label text-ink">
    <Icon aria-hidden="true" className="size-4 text-primary" />{label}
  </span>;
}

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
      <div className="hero-panel max-w-reading space-y-6 p-6 md:p-10">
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
  const submitSection = useRef<HTMLElement>(null);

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
    requestAnimationFrame(() => questionHeading.current?.focus());
    // Remembering the position is a convenience after a refresh; a failure must not interrupt the exam.
    const expected = serverPosition.current;
    void saveAttemptPosition(attemptId, index, expected).then((result) => { if (result.ok) serverPosition.current = result.value.position; });
  }

  function openSubmission() {
    setSubmission({ phase: "reviewing" });
    setReviewing(true);
    requestAnimationFrame(() => submitSection.current?.focus());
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
  const answeredCount = questions.length - unansweredIndexes.length;
  const current = questions[position];
  const entry = current ? entries[current.question.id] : undefined;

  return (
    <div className="space-y-6 md:space-y-8">
      <header className="sticky top-0 z-20 -mx-4 border-b border-hairline bg-canvas/95 px-4 pt-3 backdrop-blur supports-[backdrop-filter]:bg-canvas/85">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 pb-3">
          <div className="min-w-0">
            {/* Hidden on a phone, where the sticky bar must stay short; the page title says it too. */}
            <p className="hidden items-center gap-2 text-label text-primary sm:inline-flex">
              <span aria-hidden="true" className="size-2 rounded-pill bg-coral-decorative" />Пробна матура
            </p>
            <h1 className="truncate text-title font-semibold">{initialView.title}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {clock.deadline && <ExamCountdown deadline={clock.deadline} serverNow={clock.serverNow} onExpire={() => { void finishAndShowResult("expired"); }} onResync={resync} />}
            <OverallSaveIndicator status={overall} />
          </div>
        </div>
        {/* The share of answered tasks, written out in the navigator; it moves only when that share changes. */}
        <div aria-hidden="true" className="-mx-4 h-1 bg-surface-card">
          <div className="progress-meter-fill h-full bg-primary" style={{ transform: `scaleX(${questions.length > 0 ? answeredCount / questions.length : 0})` }} />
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
            <section ref={submitSection} tabIndex={-1} aria-label="Предаване на матурата" className="assessment-panel space-y-6 p-4 transition-[opacity,translate] duration-(--duration-base) ease-enter starting:translate-y-(--motion-distance-sm) starting:opacity-0 md:p-8">
              <SubmissionReview total={questions.length} unansweredIndexes={unansweredIndexes} status={submission}
                onConfirm={() => { void confirmSubmission(); }} onGoToQuestion={navigate} />
            </section>
          ) : current && entry ? (
            <QuestionBesidePassages questions={questions} index={position} passages={initialView.passages} nouns={{ one: "задача", many: "задачи" }}>
              <section aria-labelledby="question-heading" className="assessment-panel p-4 md:p-8">
                {/* Keyed by question: a calm entrance of at most `base` and `sm` in the direction of travel (DESIGN.md §10.1 focus tier). */}
                <div key={current.question.id} className={`space-y-6 transition-[opacity,translate] duration-(--duration-base) ease-enter starting:opacity-0 ${direction === "next" ? "starting:translate-x-(--motion-distance-sm)" : "starting:-translate-x-(--motion-distance-sm)"}`}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-4">
                      <span aria-hidden="true" className="number-badge">{position + 1}</span>
                      <div>
                        <h2 id="question-heading" ref={questionHeading} tabIndex={-1} className="text-display-md">Задача {position + 1}</h2>
                        <p className="text-caption text-muted">от {questions.length} в матурата</p>
                      </div>
                    </div>
                    <QuestionTypeBadge type={current.question.type} />
                  </div>
                  {current.image && <ContentImageFigure image={current.image} />}
                  {current.question.type === "multiple-choice" ? (
                    <MultipleChoiceAnswer question={current.question} selectedOptionId={entry.draft === "" ? null : entry.draft}
                      onSelect={(optionId) => setDraft(current.question.id, optionId)} disabled={closing !== null} />
                  ) : (
                    <WrittenAnswer question={current.question} value={entry.draft}
                      onChange={(value) => setDraft(current.question.id, value)} disabled={closing !== null} />
                  )}
                  <div className="flex min-h-15 flex-wrap items-center justify-between gap-3 border-t border-hairline pt-4">
                    <AnswerSaveState status={entry.status} savedAt={entry.savedAt} error={entry.error} onRetry={() => { void retry(current.question.id); }} />
                    {current.question.type === "multiple-choice" && entry.draft !== "" && closing === null && (
                      <button type="button" onClick={() => setDraft(current.question.id, "")} className="inline-flex min-h-11 items-center text-label text-primary underline underline-offset-4">Изчисти избора</button>
                    )}
                  </div>
                  {/* On a phone the navigator sits below the task; these keep the next step under the thumb. */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    {position > 0
                      ? <Button type="button" variant="secondary" onClick={() => navigate(position - 1)}><ChevronLeft aria-hidden="true" />Предишна задача</Button>
                      : <span />}
                    {position < questions.length - 1
                      ? <Button type="button" variant="secondary" onClick={() => navigate(position + 1)}>Следваща задача<ChevronRight aria-hidden="true" /></Button>
                      : <Button type="button" disabled={closing !== null} onClick={openSubmission}><Send aria-hidden="true" />Към предаването</Button>}
                  </div>
                </div>
              </section>
            </QuestionBesidePassages>
          ) : (
            <Feedback tone="error">Матурата няма задачи.</Feedback>
          )}
        </div>

        <aside aria-label="Задачи и предаване" className="space-y-6 rounded-2xl border border-hairline bg-surface-soft p-4 md:p-6 lg:sticky lg:top-32">
          <QuestionNavigator items={questions.map((item, index) => ({ id: item.question.id, answered: answeredFlags[index] ?? false }))}
            currentIndex={position} onNavigate={navigate} />
          <div className="space-y-3 border-t border-hairline pt-6">
            <Button type="button" className="w-full" disabled={closing !== null || reviewing}
              onClick={openSubmission}>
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
