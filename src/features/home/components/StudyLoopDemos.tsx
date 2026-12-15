"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { ExamCountdown } from "@/features/exams/components/ExamCountdown";
import { formatRemaining, remainingDuration } from "@/features/exams/countdown";
import { MultipleChoiceAnswer } from "@/features/questions/components/MultipleChoiceAnswer";
import { QuestionNavigator } from "@/features/questions/components/QuestionNavigator";
import { usePrefersReducedMotion } from "@/lib/reduced-motion";

import { demoExamCurrentIndex, demoExamItems, demoFeedback, demoQuestion, demoRemainingMs, demoSelectedOptionId } from "../study-loop-demo";

/**
 * The real answering components with the homepage's synthetic demo data. They are pictures of
 * the product: the feature previews render them inside an `inert` frame, so nothing in them can be
 * focused or changed, and each feature's text says in words what its preview shows.
 */

function ignoreChange() {
  // The demo is a picture: its selection and current question never change.
}

/** The demo question while it is answered, or once graded when `graded` is set. */
export function DemoQuestion({ graded = false }: { graded?: boolean }) {
  return <MultipleChoiceAnswer
    question={demoQuestion}
    selectedOptionId={demoSelectedOptionId}
    onSelect={ignoreChange}
    {...(graded ? { feedback: demoFeedback } : {})}
  />;
}

/** The exam navigator with the demo question as the current one. */
export function DemoNavigator() {
  return <QuestionNavigator items={demoExamItems} currentIndex={demoExamCurrentIndex} onNavigate={ignoreChange} />;
}

/**
 * The real exam countdown, counting down from a demo time. A clock that keeps changing next to
 * other content needs a way to stop it (DESIGN.md 10.5), so the student can stop and restart it, and
 * with reduced motion (or before the preference is known, as on the server) it does not run at all
 * and shows the time it would start from.
 */
export function DemoCountdown() {
  const reducedMotion = usePrefersReducedMotion();
  const [stoppedByStudent, setStoppedByStudent] = useState(false);
  const [remainingAtStart, setRemainingAtStart] = useState(demoRemainingMs);
  const runningSince = useRef<number | null>(null);
  const running = !reducedMotion && !stoppedByStudent;

  function toggle() {
    if (running) {
      // Keep the time the clock showed, so restarting continues from there.
      const elapsed = runningSince.current === null ? 0 : Date.now() - runningSince.current;
      setRemainingAtStart(Math.max(0, remainingAtStart - elapsed));
      runningSince.current = null;
      setStoppedByStudent(true);
      return;
    }
    setStoppedByStudent(false);
  }

  // The countdown below starts counting when it mounts, in the same commit as this effect.
  useEffect(() => {
    if (running) runningSince.current = Date.now();
  }, [running, remainingAtStart]);

  return <div className="flex flex-wrap items-center justify-between gap-3">
    <div inert>
      {running
        ? <ExamCountdown deadline={new Date(remainingAtStart).toISOString()} serverNow={new Date(0).toISOString()} />
        : <StoppedClock remaining={remainingAtStart} />}
    </div>
    {/* With reduced motion the clock never runs, so there is nothing to stop. The button keeps its
        place while hidden (and before hydration), so the card does not shift when it appears. */}
    <button type="button" onClick={toggle} aria-hidden={reducedMotion || undefined} tabIndex={reducedMotion ? -1 : undefined}
      className={`inline-flex min-h-11 items-center gap-2 rounded-md border border-border-control bg-canvas px-3 text-label text-ink hover:bg-surface-soft ${reducedMotion ? "invisible" : ""}`}>
      {running ? <Pause aria-hidden="true" className="size-4" /> : <Play aria-hidden="true" className="size-4" />}
      {running ? "Спри часовника" : "Пусни часовника"}
    </button>
  </div>;
}

/** The countdown's own look while it is stopped: the same label, number, and type. */
function StoppedClock({ remaining }: { remaining: number }) {
  return <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
    <span className="text-label text-muted">Оставащо време</span>
    <time dateTime={remainingDuration(remaining)} className="text-title text-ink tabular-nums">{formatRemaining(remaining)}</time>
  </div>;
}
