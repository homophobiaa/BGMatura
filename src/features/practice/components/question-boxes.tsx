"use client";

import { Minus } from "lucide-react";

import { PenSign } from "@/features/questions/components/pen-sign";

import { questionOutcome, type AttemptQuestionView } from "../attempt-view";

const spokenOutcome = {
  unanswered: "без отговор",
  correct: "вярно",
  incorrect: "грешно",
  "self-review": "за самооценка",
  ungraded: "изпратен отговор",
} as const;

/** What stands in the box of a question: its number, then a tick, a cross, or a dash where nothing is graded. */
function BoxContent({ item, number }: { item: AttemptQuestionView; number: number }) {
  const outcome = questionOutcome(item);
  if (outcome === "unanswered") return number;
  if (outcome === "correct") return <PenSign right className="size-7 text-success" />;
  if (outcome === "incorrect") return <PenSign right={false} className="size-7 text-primary" />;
  return <Minus aria-hidden="true" strokeWidth={4} className="size-6 text-pen" />;
}

/** A small box for every question: how the practice is going, and the way to any question. */
export function QuestionBoxes({ questions, currentIndex, onNavigate }: {
  questions: readonly AttemptQuestionView[];
  currentIndex: number;
  onNavigate: (index: number) => void;
}) {
  return <nav aria-label="Навигация по въпросите" className={questions.length > 12 ? "question-boxes-many" : undefined}>
    <ol className="flex flex-wrap gap-2 md:gap-2.5">{questions.map((item, index) => <li key={item.question.id}>
      <button type="button" className="question-box" aria-current={index === currentIndex ? "step" : undefined} onClick={() => onNavigate(index)}
        aria-label={`Въпрос ${index + 1}, ${spokenOutcome[questionOutcome(item)]}`}>
        <BoxContent item={item} number={index + 1} />
      </button>
    </li>)}</ol>
  </nav>;
}
