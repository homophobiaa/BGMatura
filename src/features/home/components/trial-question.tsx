"use client";

import { useEffect, useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Feedback } from "@/components/ui/feedback";
import { StartPracticeButton } from "@/features/practice/components/start-practice-button";
import { MultipleChoiceAnswer } from "@/features/questions/components/MultipleChoiceAnswer";
import type { MultipleChoiceQuestion } from "@/features/questions/types";

import { checkTrialAnswer, type TrialVerdict } from "../check-trial-answer";

const failureMessage = "Отговорът не можа да се провери. Опитай пак.";

/** A real question on the home page. It is graded by the server and nothing about the visitor is kept. */
export function TrialQuestion({ question }: { question: MultipleChoiceQuestion }) {
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [verdict, setVerdict] = useState<TrialVerdict | null>(null);
  const [failed, setFailed] = useState(false);
  const [checking, startChecking] = useTransition();
  const verdictLine = useRef<HTMLParagraphElement>(null);

  // The pressed button is gone; the verdict takes the focus and is read out.
  useEffect(() => {
    if (verdict) verdictLine.current?.focus({ preventScroll: true });
  }, [verdict]);

  function check() {
    if (selectedOptionId === null) return;
    startChecking(async () => {
      setFailed(false);
      try {
        const answer = await checkTrialAnswer({ questionId: question.id, selectedOptionId });
        setFailed(answer === null);
        setVerdict(answer);
      } catch {
        // The connection failed: the choice stays, so the visitor can press again.
        setFailed(true);
      }
    });
  }

  return <div className="notebook-sheet practice-session" data-feedback-reveal={verdict ? "" : undefined}>
    <MultipleChoiceAnswer question={question} selectedOptionId={selectedOptionId} disabled={checking} onSelect={setSelectedOptionId}
      {...(verdict ? { feedback: { correctOptionId: verdict.correctOptionId } } : {})} />
    <div className="mt-5 space-y-4">
      {verdict
        ? <>
          <p ref={verdictLine} tabIndex={-1} data-feedback-marker="" className={`w-fit font-hand text-[1.875rem] font-semibold leading-tight outline-none ${verdict.correct ? "text-success" : "text-primary"}`}>{verdict.correct ? "Вярно" : "Грешно"}</p>
          <p data-feedback-explanation="" className="max-w-reading whitespace-pre-wrap text-body-lg [overflow-wrap:anywhere]">{verdict.explanation}</p>
          <StartPracticeButton from={{ size: 10 }} label="Още въпроси" />
        </>
        : <Button type="button" busy={checking} disabled={selectedOptionId === null} onClick={check}>Провери отговора</Button>}
      {failed && <Feedback tone="error">{failureMessage}</Feedback>}
    </div>
  </div>;
}
