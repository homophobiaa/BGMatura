"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CircleCheck, Flag, Lock, Send, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Feedback } from "@/components/ui/feedback";
import { ContentImageFigure } from "@/features/images/components/content-image";
import { QuestionBesidePassages } from "@/features/passages/components/passage-panel";
import { choiceFromDraft, isAnswered, useAnswerDrafts } from "@/features/questions/answer-drafts";
import { MultipleChoiceAnswer } from "@/features/questions/components/MultipleChoiceAnswer";
import { QuestionNavigator } from "@/features/questions/components/QuestionNavigator";
import { WrittenAnswer } from "@/features/questions/components/WrittenAnswer";
import type { SubmittedAnswer } from "@/features/questions/types";
import { feedbackAnnouncement, type AttemptQuestionView, type AttemptView } from "../attempt-view";
import { finishPracticeAttempt, readPracticeAttempt, savePracticePosition, submitPracticeAnswer } from "./practice-api";
import { PracticeSummary } from "./practice-summary";
import { AnsweredQuestion } from "./question-feedback";
import { StartPracticeButton } from "./start-practice-button";

type Lesson = { title: string; slug: string };

/** Turns the student's draft into the answer the server expects. */
function toSubmittedAnswer(item: AttemptQuestionView, draft: string): SubmittedAnswer {
  const { question } = item;
  if (question.type === "multiple-choice") return { questionId: question.id, type: "multiple-choice", selectedOptionId: choiceFromDraft(draft) };
  return { questionId: question.id, type: question.type, text: draft };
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
  if (!view) return <PracticeSessionSkeleton />;
  if (view.state !== "ACTIVE") return <PracticeSummary view={view} topicId={topicId} lessons={lessons} />;

  const current = view.questions[position];
  if (!current) return <Feedback tone="error">Упражнението няма въпроси.</Feedback>;
  const draft = drafts[current.question.id] ?? "";
  const answeredCount = view.questions.filter((item) => item.answer !== null).length;
  const unansweredCount = view.questions.length - answeredCount;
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

  const progress = view.questions.length > 0 ? answeredCount / view.questions.length : 0;

  return <div className="practice-session space-y-8" data-feedback-reveal={justGradedId === current.question.id ? "" : undefined}>
    <header className="hero-panel space-y-4 p-6 md:p-8">
      <div className="space-y-2">
        <p className="inline-flex items-center gap-2 text-label text-primary">
          <span aria-hidden="true" className="size-2 rounded-pill bg-coral-decorative" />Упражнение
        </p>
        <h1 className="[overflow-wrap:anywhere]">{view.title}</h1>
      </div>
      <div className="flex items-center gap-4">
        <div aria-hidden="true" className="h-2 flex-1 overflow-hidden rounded-pill bg-canvas">
          <div className="practice-progress-fill h-full origin-left rounded-pill bg-primary" style={{ transform: `scaleX(${progress})` }} />
        </div>
        <p className="shrink-0 text-caption text-muted tabular-nums">{answeredCount} от {view.questions.length} с отговор</p>
      </div>
    </header>
    <p role="status" className="sr-only">{announcement}</p>

    <div className="grid gap-8 lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start lg:gap-12">
      <div className="rounded-2xl border border-hairline bg-surface-soft p-4 md:p-6 lg:sticky lg:top-8">
        <QuestionNavigator items={view.questions.map((item) => ({ id: item.question.id, answered: item.answer !== null }))} currentIndex={position} onNavigate={navigate} />
      </div>

      <div className="min-w-0 space-y-8">
        <QuestionBesidePassages questions={view.questions} index={position} passages={view.passages} nouns={{ one: "въпрос", many: "въпроси" }}>
          <section aria-labelledby="current-question" className="assessment-panel space-y-6 p-4 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-4">
                <span aria-hidden="true" className="number-badge">{position + 1}</span>
                <h2 id="current-question" ref={questionHeading} tabIndex={-1} className="text-display-md">Въпрос {position + 1}</h2>
              </div>
              {current.answer && <span className="inline-flex items-center gap-2 rounded-pill border border-hairline bg-canvas px-3 py-1 text-label text-ink">
                <Lock aria-hidden="true" className="size-4 text-primary" />Отговорът е изпратен
              </span>}
            </div>
            {current.image && <ContentImageFigure key={current.image.id} image={current.image} />}
            {current.answer
              ? <div className="space-y-4"><AnsweredQuestion item={current} /></div>
              : <div className="space-y-4">
                {current.question.type === "multiple-choice"
                  ? <MultipleChoiceAnswer question={current.question} selectedOptionId={choiceFromDraft(draft)} disabled={busy}
                    onSelect={(optionId) => setDraft(current.question.id, optionId)} />
                  : <WrittenAnswer question={current.question} value={draft} disabled={busy} onChange={(value) => setDraft(current.question.id, value)} />}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-hairline pt-4">
                  <Button type="button" busy={busy} disabled={!isAnswered(current.question, draft)} onClick={() => submitAnswer(current)}>
                    {written ? <Send aria-hidden="true" /> : <CircleCheck aria-hidden="true" />}
                    {written ? "Изпрати отговора" : "Провери отговора"}
                  </Button>
                  <p className="text-caption text-muted">След като изпратиш отговора, той не може да се промени.</p>
                </div>
              </div>}
            {actionError && <Feedback tone="error">{actionError}</Feedback>}
          </section>
        </QuestionBesidePassages>

        <section aria-labelledby="finish-heading" className="space-y-3 border-t border-hairline pt-6">
          <h2 id="finish-heading" className="sr-only">Приключване</h2>
          {!confirmingFinish
            ? <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <Button type="button" variant="secondary" disabled={busy} onClick={() => unansweredCount > 0 ? setConfirmingFinish(true) : finish()}><Flag aria-hidden="true" />Приключи упражнението</Button>
              <p className="text-caption text-muted">{unansweredCount === 0 ? "Отговорил си на всички въпроси." : "Можеш да приключиш по всяко време."}</p>
            </div>
            : <div role="group" aria-label="Потвърди приключването" className="space-y-3 rounded-lg border border-hairline bg-surface-soft p-4 transition-[opacity,translate] duration-(--duration-base) ease-enter starting:translate-y-(--motion-distance-sm) starting:opacity-0">
              <p className="flex items-start gap-3"><TriangleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-warning" /><span>{unansweredCount === 1 ? "Един въпрос е без отговор." : `${unansweredCount} въпроса са без отговор.`} Ще се отчетат като пропуснати. Да приключа ли?</span></p>
              <div className="flex flex-wrap gap-3">
                <Button type="button" busy={busy} onClick={finish}>Да, приключи</Button>
                <Button type="button" variant="secondary" disabled={busy} onClick={() => setConfirmingFinish(false)}>Продължи упражнението</Button>
              </div>
            </div>}
        </section>
      </div>
    </div>
  </div>;
}

/** Shaped like the session, so nothing jumps when it arrives. Static: no shimmer. */
function PracticeSessionSkeleton() {
  return <div className="space-y-8" aria-busy="true">
    <p role="status" className="sr-only">Зареждане на упражнението…</p>
    <div aria-hidden="true" className="space-y-4 rounded-[1.25rem] border border-hairline bg-surface-soft p-6 md:p-8">
      <div className="h-5 w-28 rounded-md bg-surface-card" />
      <div className="h-9 w-2/3 rounded-md bg-surface-card" />
      <div className="h-2 rounded-pill bg-canvas" />
    </div>
    <div aria-hidden="true" className="grid gap-8 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-12">
      <div className="h-32 rounded-lg bg-surface-soft" />
      <div className="h-80 rounded-lg bg-surface-card" />
    </div>
  </div>;
}
