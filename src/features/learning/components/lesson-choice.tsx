"use client";

import { Check, X } from "lucide-react";
import { useState } from "react";

import type { LearningContent } from "../content";

type Choice = Extract<LearningContent["blocks"][number], { type: "choice" }>;

/**
 * A small exercise in the middle of a lesson: choose, and see at once why. It is not graded and not kept, and a
 * student may try the other answers. Without JavaScript the answer is written under it.
 */
export function LessonChoice({ choice }: { choice: Choice }) {
  const [chosen, setChosen] = useState<number | null>(null);
  const right = chosen === choice.correct;
  return <section aria-label="Опитай" className="lesson-choice">
    <p className="font-hand text-[1.375rem] leading-tight text-pen">Опитай</p>
    <p className="mt-1 font-bold">{choice.question}</p>
    <div className="mt-4 flex flex-wrap gap-3">{choice.options.map((option, index) =>
      <button key={index} type="button" aria-pressed={chosen === index} onClick={() => setChosen(index)}
        data-verdict={chosen === index ? (right ? "right" : "wrong") : undefined}>
        {chosen === index && (right ? <Check aria-hidden="true" /> : <X aria-hidden="true" />)}{option}
      </button>)}</div>
    <div role="status">{chosen !== null && <p className="mt-4">
      <strong className={right ? "text-success" : "text-error"}>{right ? "Да!" : "Не съвсем."}</strong> {right ? choice.explanation : "Помисли пак и опитай друг отговор."}
    </p>}</div>
    <noscript><p className="mt-4">Верният отговор е „{choice.options[choice.correct]}“. {choice.explanation}</p></noscript>
  </section>;
}
