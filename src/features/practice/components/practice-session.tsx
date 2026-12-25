"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ArrowRight, ChevronLeft, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Feedback } from "@/components/ui/feedback";
import { ContentImageFigure } from "@/features/images/components/content-image";
import { QuestionBesidePassages } from "@/features/passages/components/passage-panel";
import { choiceFromDraft, isAnswered, useAnswerDrafts } from "@/features/questions/answer-drafts";
import { MultipleChoiceAnswer, optionLetters } from "@/features/questions/components/MultipleChoiceAnswer";
import { WrittenAnswer } from "@/features/questions/components/WrittenAnswer";
import type { SubmittedAnswer } from "@/features/questions/types";
import { feedbackAnnouncement, questionOutcome, type AttemptQuestionView, type AttemptView } from "../attempt-view";
import { finishPracticeAttempt, readPracticeAttempt, savePracticePosition, submitPracticeAnswer } from "./practice-api";
import { PracticeLandscape } from "./practice-landscape";
import { PracticeSummary } from "./practice-summary";
import { QuestionBoxes } from "./question-boxes";
import { AnsweredQuestion } from "./question-feedback";
import { StartPracticeButton } from "./start-practice-button";

type Lesson = { title: string; slug: string };

/** Turns the student's draft into the answer the server expects. */
function toSubmittedAnswer(item: AttemptQuestionView, draft: string): SubmittedAnswer {
  const { question } = item;
  if (question.type === "multiple-choice") return { questionId: question.id, type: "multiple-choice", selectedOptionId: choiceFromDraft(draft) };
  return { questionId: question.id, type: question.type, text: draft };
}

/** Where to go next: the first question without an answer after this one, then from the start. Null when none is left. */
function nextOpenQuestion(questions: readonly AttemptQuestionView[], position: number): number | null {
  const open = questions.flatMap((item, index) => item.answer === null && index !== position ? [index] : []);
  return open.find((index) => index > position) ?? open[0] ?? null;
}

/** The option a key stands for: its letter in the matura (А, Б, В, Г) or its number. */
function optionForKey(key: string): number {
  const letter = optionLetters.findIndex((candidate) => candidate === key.toLocaleUpperCase("bg"));
  return letter >= 0 ? letter : Number.parseInt(key, 10) - 1;
}

/** The frame of every state of a practice: the landscape, the topic, and the desk in front of it. */
function PracticeFrame({ view, children }: { view: AttemptView | null; children: ReactNode }) {
  const outcomes = view?.questions.map(questionOutcome) ?? [];
  return <div>
    <PracticeLandscape rightAnswers={outcomes.filter((outcome) => outcome === "correct" || outcome === "self-review").length} questionCount={outcomes.length} />
    <div className="relative -mt-32 md:-mt-56">
      <h1 className="mx-auto min-h-8 max-w-[46rem] font-serif text-display-md text-ink [overflow-wrap:anywhere] md:min-h-10 md:text-display-lg">{view?.title}</h1>
      {children}
    </div>
  </div>;
}

/**
 * One anonymous practice session. The server owns every answer and grade: the page
 * loads the session, sends one answer at a time, and shows feedback only from the
 * server's reply. Unsent drafts stay in memory while the student moves between questions.
 */
export function PracticeSession({ attemptId, topicId, lessons }: { attemptId: string; topicId: string; lessons: Lesson[] }) {
  const [view, setView] = useState<AttemptView | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [position, setPosition] = useState(0);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmingFinish, setConfirmingFinish] = useState(false);
  const { drafts, setDraft } = useAnswerDrafts();
  const inFlight = useRef(false);
  const serverPosition = useRef(0);
  const positionSaves = useRef<Promise<void>>(Promise.resolve());
  const questionHeading = useRef<HTMLHeadingElement>(null);
  // The question graded by the last answer sent from this page. Only it plays the feedback
  // choreography (#187); moving to another question clears it, so nothing replays on return.
  const [justGradedId, setJustGradedId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const ready = view?.state === "ACTIVE";

  // The student came here to answer, and the key shortcuts work only from inside the question.
  useEffect(() => {
    if (ready) questionHeading.current?.focus({ preventScroll: true });
  }, [ready]);

  useEffect(() => {
    let cancelled = false;
    void readPracticeAttempt(attemptId).then((result) => {
      if (cancelled) return;
      if (!result.ok) { setLoadError(result.message); return; }
      if (result.value.mode !== "PRACTICE") { setLoadError("Това не е упражнение."); return; }
      setView(result.value);
      setPosition(Math.min(result.value.position, Math.max(result.value.questions.length - 1, 0)));
      serverPosition.current = result.value.position;
    });
    return () => { cancelled = true; };
  }, [attemptId]);

  async function runOnce(operation: () => Promise<void>) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setActionError(null);
    // Answers and finishing wait for earlier position saves, so once feedback (or the summary)
    // is shown, the remembered position is already stored and a refresh restores it.
    try { await positionSaves.current; await operation(); }
    finally { inFlight.current = false; setBusy(false); }
  }

  if (loadError) {
    return <div className="hero-panel max-w-reading space-y-6 p-6 md:p-10">
      <p className="text-label text-primary">Упражнение</p>
      <h1>Упражнението не е достъпно</h1>
      <Feedback tone="error">{loadError}</Feedback>
      <div className="flex flex-wrap items-start gap-3">
        <StartPracticeButton topicId={topicId} label="Започни ново упражнение" />
        <Link href="/testove" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Към всички теми</Link>
      </div>
    </div>;
  }
  if (!view) return <PracticeFrame view={null}><PracticeSessionSkeleton /></PracticeFrame>;
  if (view.state !== "ACTIVE") return <PracticeFrame view={view}><PracticeSummary view={view} topicId={topicId} lessons={lessons} /></PracticeFrame>;

  const current = view.questions[position];
  if (!current) return <Feedback tone="error">Упражнението няма въпроси.</Feedback>;
  const draft = drafts[current.question.id] ?? "";
  const unansweredCount = view.questions.filter((item) => item.answer === null).length;
  const nextOpen = nextOpenQuestion(view.questions, position);
  const written = current.question.type !== "multiple-choice" && current.question.type !== "short-response";

  function navigate(index: number) {
    setPosition(index);
    setActionError(null);
    setConfirmingFinish(false);
    setJustGradedId(null);
    setAnnouncement("");
    questionHeading.current?.focus();
    // Remembering the position is a convenience for refreshes; a failure must not block studying.
    // Saves run one after another: each must name the position the previous one stored, so
    // quick back-and-forth clicks would otherwise conflict and leave a stale position behind.
    positionSaves.current = positionSaves.current.then(async () => {
      const result = await savePracticePosition(attemptId, index, serverPosition.current);
      if (result.ok) serverPosition.current = result.value.position;
    });
  }

  function submitAnswer(item: AttemptQuestionView) {
    void runOnce(async () => {
      const result = await submitPracticeAnswer(attemptId, toSubmittedAnswer(item, drafts[item.question.id] ?? ""), item.revision);
      if (!result.ok) { setActionError(result.message); return; }
      const saved = result.value;
      setView((previous) => previous && {
        ...previous,
        questions: previous.questions.map((existing) => existing.question.id === saved.question.id ? saved : existing),
      });
      setJustGradedId(saved.question.id);
      setAnnouncement(feedbackAnnouncement(saved));
      // The send button is gone; keep focus in the question instead of losing it to the page.
      questionHeading.current?.focus({ preventScroll: true });
    });
  }

  function finish() {
    void runOnce(async () => {
      const result = await finishPracticeAttempt(attemptId);
      if (!result.ok) { setActionError(result.message); return; }
      setView(result.value);
      window.scrollTo({ top: 0 });
    });
  }

  function goOn() {
    if (nextOpen === null) finish();
    else navigate(nextOpen);
  }

  /** А–Г or 1–4 choose an answer, and Enter does what the main button does. Only inside the question (WCAG 2.1.4). */
  function onShortcut(event: KeyboardEvent<HTMLElement>, item: AttemptQuestionView) {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || busy) return;
    const target = event.target;
    if (target instanceof HTMLTextAreaElement || target instanceof HTMLButtonElement || target instanceof HTMLAnchorElement) return;
    if (event.key === "Enter") {
      event.preventDefault();
      if (item.answer) goOn();
      else if (isAnswered(item.question, draft)) submitAnswer(item);
      return;
    }
    if (item.answer || item.question.type !== "multiple-choice") return;
    const option = item.question.options[optionForKey(event.key)];
    if (option) setDraft(item.question.id, option.id);
  }

  return <PracticeFrame view={view}>
    <div className="practice-session mt-3 space-y-4 md:mt-4 md:space-y-5" data-feedback-reveal={justGradedId === current.question.id ? "" : undefined}>
      <p role="status" className="sr-only">{announcement}</p>
      <div className="mx-auto max-w-[46rem]"><QuestionBoxes questions={view.questions} currentIndex={position} onNavigate={navigate} /></div>

      <div className={current.passageIds.length > 0 ? "mx-auto max-w-[46rem] xl:max-w-none" : "mx-auto max-w-[46rem]"}>
        <QuestionBesidePassages questions={view.questions} index={position} passages={view.passages} nouns={{ one: "въпрос", many: "въпроси" }}>
          <section aria-labelledby="current-question" className="notebook-sheet" onKeyDown={(event) => onShortcut(event, current)}>
            <h2 id="current-question" ref={questionHeading} tabIndex={-1} className="mb-2 w-fit font-hand text-note text-pen">Въпрос {position + 1} от {view.questions.length}</h2>
            <div key={current.question.id} className="question-arrival space-y-5">
              {current.image && <ContentImageFigure image={current.image} />}
              {current.answer
                ? <>
                  <AnsweredQuestion item={current} />
                  <Button type="button" busy={busy} onClick={goOn}>{nextOpen === null ? "Виж резултата" : "Следващ въпрос"}<ArrowRight aria-hidden="true" /></Button>
                </>
                : <>
                  {current.question.type === "multiple-choice"
                    ? <MultipleChoiceAnswer question={current.question} selectedOptionId={choiceFromDraft(draft)} disabled={busy}
                      onSelect={(optionId) => setDraft(current.question.id, optionId)} />
                    : <WrittenAnswer question={current.question} value={draft} disabled={busy} onChange={(value) => setDraft(current.question.id, value)} />}
                  <div className="flex flex-wrap items-center gap-3">
                    <Button type="button" busy={busy} disabled={!isAnswered(current.question, draft)} onClick={() => submitAnswer(current)}>
                      {written ? "Изпрати отговора" : "Провери отговора"}
                    </Button>
                    {nextOpen !== null && <Button type="button" variant="ghost" disabled={busy} onClick={goOn}>Пропусни засега</Button>}
                  </div>
                  <p className="text-caption text-muted">
                    Изпратеният отговор не може да се промени.
                    {current.question.type === "multiple-choice" && <span className="hidden pointer-fine:inline"> От клавиатурата: А–{optionLetters[current.question.options.length - 1] ?? "Г"} избира, Enter проверява.</span>}
                  </p>
                </>}
              {actionError && <Feedback tone="error">{actionError}</Feedback>}
            </div>
          </section>
        </QuestionBesidePassages>
      </div>

      <section aria-labelledby="finish-heading" className="mx-auto max-w-[46rem]">
        <h2 id="finish-heading" className="sr-only">Други действия</h2>
        {!confirmingFinish
          ? <div className="flex flex-wrap items-center justify-between gap-2">
            <Button type="button" variant="ghost" disabled={busy || position === 0} onClick={() => navigate(position - 1)}><ChevronLeft aria-hidden="true" />Предишен въпрос</Button>
            {unansweredCount > 0 && <Button type="button" variant="ghost" disabled={busy} onClick={() => setConfirmingFinish(true)}>Приключи упражнението</Button>}
          </div>
          : <div role="group" aria-label="Потвърди приключването" className="space-y-3 rounded-lg bg-surface-card p-4 transition-[opacity,translate] duration-(--duration-base) ease-enter starting:translate-y-(--motion-distance-sm) starting:opacity-0 md:p-6">
            <p className="flex items-start gap-3"><TriangleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-warning" /><span>{unansweredCount === 1 ? "Един въпрос е без отговор." : `${unansweredCount} въпроса са без отговор.`} Ще се отчетат като пропуснати. Да приключа ли?</span></p>
            <div className="flex flex-wrap gap-3">
              <Button type="button" busy={busy} onClick={finish}>Да, приключи</Button>
              <Button type="button" variant="secondary" disabled={busy} onClick={() => setConfirmingFinish(false)}>Продължи упражнението</Button>
            </div>
          </div>}
      </section>
    </div>
  </PracticeFrame>;
}

/** Shaped like the session, so nothing jumps when it arrives. Static: no shimmer. */
function PracticeSessionSkeleton() {
  return <div className="mx-auto mt-3 max-w-[46rem] space-y-4 md:mt-4 md:space-y-5" aria-busy="true">
    <p role="status" className="sr-only">Зареждане на упражнението…</p>
    <div aria-hidden="true" className="h-11" />
    <div aria-hidden="true" className="notebook-sheet min-h-96" />
  </div>;
}
