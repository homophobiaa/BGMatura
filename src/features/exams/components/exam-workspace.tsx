"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bookmark, ChevronLeft, ChevronRight, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Feedback } from "@/components/ui/feedback";
import { finishAttempt, readAttempt, saveAttemptPosition } from "@/features/attempts/attempt-client";
import type { AttemptView } from "@/features/attempts/attempt-view";
import { ContentImageFigure } from "@/features/images/components/content-image";
import { QuestionBesidePassages } from "@/features/passages/components/passage-panel";
import { MultipleChoiceAnswer } from "@/features/questions/components/MultipleChoiceAnswer";
import { WrittenAnswer } from "@/features/questions/components/WrittenAnswer";
import { forgetActiveExam, rememberActiveExam } from "../active-exam-record";
import { draftHasAnswer, overallSaveStatus, unsavedDraftsKey } from "../exam-drafts";
import { readMarks, storeMarks } from "../exam-marks";
import { nextUnanswered, placeParts } from "../exam-parts";
import { examCatalogPath, examResultPath } from "../exam-paths";
import { countTasks } from "../exam-presentation";
import { ExamCountdown } from "./ExamCountdown";
import { ExamTasks } from "./exam-tasks";
import { AnswerSaveState, OverallSaveIndicator } from "./save-indicator";
import { SubmissionReview, type SubmissionStatus } from "./SubmissionReview";
import { useExamAutosave } from "./use-exam-autosave";
import { useLeaveWarning } from "./use-leave-warning";

type Load =
  | { readonly phase: "loading" }
  | { readonly phase: "unavailable"; readonly message: string }
  | { readonly phase: "active"; readonly view: AttemptView };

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

/** Shaped like the exam, so nothing jumps when it arrives. Static: no shimmer. */
function WorkspaceSkeleton() {
  return <div aria-busy="true" className="exam-desk">
    <p role="status" className="sr-only">Зареждане на матурата…</p>
    <div aria-hidden="true" className="exam-bar min-h-18" />
    <div aria-hidden="true" className="exam-columns"><div className="notebook-sheet mx-auto min-h-96 w-full max-w-[52rem]" /></div>
  </div>;
}

function ActiveExam({ initialView }: { initialView: AttemptView }) {
  const router = useRouter();
  const attemptId = initialView.id;
  const questions = initialView.questions;
  const [clock, setClock] = useState({ deadline: initialView.deadline, serverNow: initialView.serverNow });
  const [position, setPosition] = useState(Math.min(initialView.position, Math.max(questions.length - 1, 0)));
  const [marks, setMarks] = useState<readonly string[]>(() => readMarks(attemptId));
  /** Only on narrow screens, where the list of tasks opens over the task. */
  const [listOpen, setListOpen] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [submission, setSubmission] = useState<SubmissionStatus>({ phase: "reviewing" });
  const [closing, setClosing] = useState<null | "expired" | "submitting">(null);
  const serverPosition = useRef(initialView.position);
  const finishing = useRef(false);
  const questionHeading = useRef<HTMLHeadingElement>(null);
  const submitSection = useRef<HTMLElement>(null);
  const listButton = useRef<HTMLButtonElement>(null);
  const listPanel = useRef<HTMLElement>(null);

  const finishAndShowResult = useCallback(async (reason: "expired" | "submitted") => {
    if (finishing.current) return;
    finishing.current = true;
    if (reason === "expired") setClosing("expired");
    const result = await finishAttempt(attemptId);
    if (result.ok) {
      forgetActiveExam(attemptId);
      storeMarks(attemptId, []);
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
    setPosition(index);
    setReviewing(false);
    setListOpen(false);
    requestAnimationFrame(() => questionHeading.current?.focus());
    // Remembering the position is a convenience after a refresh; a failure must not interrupt the exam.
    const expected = serverPosition.current;
    void saveAttemptPosition(attemptId, index, expected).then((result) => { if (result.ok) serverPosition.current = result.value.position; });
  }

  function openSubmission() {
    setSubmission({ phase: "reviewing" });
    setReviewing(true);
    setListOpen(false);
    requestAnimationFrame(() => {
      submitSection.current?.focus({ preventScroll: true });
      submitSection.current?.scrollIntoView();
    });
  }

  function toggleMark(questionId: string) {
    const next = marks.includes(questionId) ? marks.filter((id) => id !== questionId) : [...marks, questionId];
    setMarks(next);
    storeMarks(attemptId, next);
  }

  function openList() {
    setListOpen(true);
    requestAnimationFrame(() => listPanel.current?.focus());
  }

  function closeList() {
    setListOpen(false);
    listButton.current?.focus();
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
  const markedIndexes = questions.flatMap((item, index) => marks.includes(item.question.id) ? [index] : []);
  const answeredCount = questions.length - unansweredIndexes.length;
  const nextOpen = nextUnanswered(answeredFlags, position);
  const parts = placeParts(initialView.configuration?.parts ?? [], questions.length);
  const part = parts.find(({ start, questionCount }) => position < start + questionCount);
  const current = questions[position];
  const entry = current ? entries[current.question.id] : undefined;
  const marked = current ? marks.includes(current.question.id) : false;

  return (
    <div className="exam-desk">
      <header className="exam-bar">
        <div className="exam-bar-row">
          <h1 className="hidden min-w-0 flex-1 truncate text-title md:block">{initialView.title}</h1>
          {clock.deadline && <ExamCountdown deadline={clock.deadline} serverNow={clock.serverNow} onExpire={() => { void finishAndShowResult("expired"); }} onResync={resync} />}
          <OverallSaveIndicator status={overall} />
          <button ref={listButton} type="button" aria-expanded={listOpen} aria-controls="exam-tasks" onClick={listOpen ? closeList : openList}
            className="inline-flex min-h-11 items-center rounded-pill border-2 border-ink bg-canvas px-4 text-label text-ink lg:hidden">
            Задачи<span className="ml-2 tabular-nums text-muted">{answeredCount}/{questions.length}</span>
          </button>
        </div>
      </header>

      <div className="exam-columns">
        <div className="mx-auto w-full min-w-0 space-y-6">
          {closing === "expired" && <Feedback tone="warning">Времето изтече. Предаваме последните запазени отговори…</Feedback>}
          {restoredCount > 0 && (
            <Feedback tone="warning">
              {restoredCount === 1 ? "Възстановихме 1 отговор, който не беше запазен" : `Възстановихме ${restoredCount} отговора, които не бяха запазени`} преди презареждането. Запазваме сега.
            </Feedback>
          )}
          {reviewing ? (
            <section ref={submitSection} tabIndex={-1} aria-label="Предаване на матурата" className="notebook-sheet mx-auto max-w-[52rem]">
              <SubmissionReview total={questions.length} unansweredIndexes={unansweredIndexes} markedIndexes={markedIndexes} status={submission}
                onConfirm={() => { void confirmSubmission(); }} onGoToQuestion={navigate} />
            </section>
          ) : current && entry ? (
            <div className={current.passageIds.length > 0 ? undefined : "mx-auto max-w-[52rem]"}>
              <QuestionBesidePassages questions={questions} index={position} passages={initialView.passages} nouns={{ one: "задача", many: "задачи" }}>
                <section aria-labelledby="question-heading" className="notebook-sheet">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                    <h2 id="question-heading" ref={questionHeading} tabIndex={-1} className="font-hand text-note text-pen">
                      Задача {position + 1} от {questions.length}{parts.length > 1 && part && <span className="text-muted">, част {part.number}</span>}
                    </h2>
                    <button type="button" aria-pressed={marked} onClick={() => toggleMark(current.question.id)}
                      className="exam-mark inline-flex min-h-11 items-center gap-2 text-label text-ink underline decoration-1 underline-offset-4">
                      <Bookmark aria-hidden="true" className="size-5 shrink-0" />{marked ? "Отбелязана" : "Отбележи за по-късно"}
                    </button>
                  </div>
                  {/* Another task simply takes the place of the last one: nothing moves while the student thinks. */}
                  <div key={current.question.id} className="space-y-6">
                    {current.image && <ContentImageFigure image={current.image} />}
                    {current.question.type === "multiple-choice" ? (
                      <MultipleChoiceAnswer question={current.question} selectedOptionId={entry.draft === "" ? null : entry.draft}
                        onSelect={(optionId) => setDraft(current.question.id, optionId)} disabled={closing !== null} />
                    ) : (
                      <WrittenAnswer question={current.question} value={entry.draft}
                        onChange={(value) => setDraft(current.question.id, value)} disabled={closing !== null} />
                    )}
                    <div className="flex min-h-11 flex-wrap items-center justify-between gap-3">
                      <AnswerSaveState status={entry.status} savedAt={entry.savedAt} error={entry.error} onRetry={() => { void retry(current.question.id); }} />
                      {current.question.type === "multiple-choice" && entry.draft !== "" && closing === null && (
                        <button type="button" onClick={() => setDraft(current.question.id, "")} className="inline-flex min-h-11 items-center text-label text-primary underline underline-offset-4">Изчисти избора</button>
                      )}
                    </div>
                  </div>
                </section>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <Button type="button" variant="ghost" disabled={position === 0} onClick={() => navigate(position - 1)} aria-label="Предишна задача"><ChevronLeft aria-hidden="true" />Предишна</Button>
                  {position < questions.length - 1
                    ? <Button type="button" onClick={() => navigate(position + 1)}>Следваща задача<ChevronRight aria-hidden="true" /></Button>
                    : <Button type="button" disabled={closing !== null} onClick={openSubmission}>Към предаването</Button>}
                </div>
              </QuestionBesidePassages>
            </div>
          ) : (
            <Feedback tone="error">Матурата няма задачи.</Feedback>
          )}
        </div>

        {listOpen && <div aria-hidden="true" className="exam-tasks-backdrop" onClick={closeList} />}
        <aside ref={listPanel} id="exam-tasks" tabIndex={-1} aria-label="Задачи и предаване" data-open={listOpen ? "" : undefined} className="exam-tasks"
          onKeyDown={(event) => { if (event.key === "Escape" && listOpen) closeList(); }}>
          <div className="flex min-h-11 items-center justify-between gap-3">
            <p className="text-ink"><strong>{answeredCount} от {questions.length}</strong> с отговор</p>
            <button type="button" aria-label="Затвори списъка" onClick={closeList} className="grid size-11 place-items-center rounded-pill text-ink hover:bg-surface-soft lg:hidden"><X aria-hidden="true" className="size-6" /></button>
          </div>
          <ExamTasks parts={parts} currentIndex={reviewing ? null : position} onNavigate={navigate}
            tasks={questions.map((item, index) => ({ id: item.question.id, answered: answeredFlags[index] ?? false, marked: marks.includes(item.question.id) }))} />
          {nextOpen !== null && <button type="button" onClick={() => navigate(nextOpen)} className="inline-flex min-h-11 items-center text-left text-label text-primary underline underline-offset-4">Към следващата без отговор</button>}
          {markedIndexes.length > 0 && <p className="flex items-center gap-2 text-caption text-muted"><Bookmark aria-hidden="true" className="exam-mark-sample size-4 shrink-0" />{countTasks(markedIndexes.length)} за по-късно</p>}
          <div className="grid gap-1 border-t border-hairline pt-4">
            <Button type="button" variant="secondary" className="w-full" disabled={closing !== null || reviewing} onClick={openSubmission}>Предай матурата</Button>
            <Link href={examCatalogPath} className="inline-flex min-h-11 items-center justify-center text-label text-muted underline underline-offset-4">Излез без предаване</Link>
            <p className="text-caption text-muted">Отговорите се пазят, но часовникът продължава да тече.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
