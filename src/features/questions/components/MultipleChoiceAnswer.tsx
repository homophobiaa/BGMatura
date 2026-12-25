"use client";

import { useId } from "react";

import type { MultipleChoiceQuestion, QuestionOption } from "../types";
import { PenSign } from "./pen-sign";

/**
 * Shown only after the server has confirmed the answer. It is passed in separately from the
 * question, so an answer key can never be part of the data used while a student is answering.
 */
export interface MultipleChoiceFeedback {
  readonly correctOptionId: string;
}

export interface MultipleChoiceAnswerProps {
  /** The public question: prompt and options, never a key. */
  readonly question: MultipleChoiceQuestion;
  /**
   * The chosen option, owned by the parent. Because the parent holds it, a choice survives
   * moving to another question and coming back, and a page refresh when the parent restores it.
   */
  readonly selectedOptionId: string | null;
  readonly onSelect: (optionId: string) => void;
  /** Present only once the answer is graded; the options are then locked and marked. */
  readonly feedback?: MultipleChoiceFeedback;
  /** Locks the options without marking them, for example while an answer is being sent. */
  readonly disabled?: boolean;
}

/** The letters the matura gives its answers. Drawn by CSS, so they are not part of an answer's accessible name. */
export const optionLetters = ["А", "Б", "В", "Г", "Д", "Е", "Ж", "З"] as const;

function optionStatus(
  option: QuestionOption,
  selectedOptionId: string | null,
  feedback: MultipleChoiceFeedback,
): "correct" | "incorrect" | "neutral" {
  if (option.id === feedback.correctOptionId) {
    return "correct";
  }

  return option.id === selectedOptionId ? "incorrect" : "neutral";
}

const textClassByStatus = { correct: "marked-right font-bold", incorrect: "marked-wrong", neutral: "" } as const;

/**
 * A group of labelled choices. It is a native radio group, so arrow keys, Tab, and touch work
 * without extra code, and each whole row is one tap target of at least 48px. On a notebook sheet the circles stand in
 * its margin (src/app/notebook.css).
 */
export function MultipleChoiceAnswer({
  question,
  selectedOptionId,
  onSelect,
  feedback,
  disabled = false,
}: MultipleChoiceAnswerProps) {
  const groupName = useId();
  const locked = disabled || feedback !== undefined;

  return (
    <fieldset className="min-w-0 border-0 p-0">
      <legend className="mb-4 max-w-reading whitespace-pre-line p-0 font-serif text-display-md text-ink [overflow-wrap:anywhere]">{question.prompt}</legend>

      <div className="flex flex-col gap-1">
        {question.options.map((option, index) => {
          const isSelected = option.id === selectedOptionId;
          const status = feedback ? optionStatus(option, selectedOptionId, feedback) : "neutral";

          return (
            <label key={option.id} className="answer-option">
              {/* The real radio button lies unseen over the drawn circle. */}
              <span className="relative flex-none">
                <input
                  type="radio"
                  name={groupName}
                  value={option.id}
                  checked={isSelected}
                  disabled={locked}
                  onChange={() => onSelect(option.id)}
                  className="absolute inset-0 z-10 size-full cursor-[inherit] opacity-0"
                />
                <span aria-hidden="true" className="answer-mark" data-letter={optionLetters[index] ?? index + 1} />
              </span>
              <span className="min-w-0 flex-1 pt-0.5 text-body-lg text-ink [overflow-wrap:anywhere]">
                <span className={`answer-text ${textClassByStatus[status]}`}>{option.text}</span>
                {status !== "neutral" ? (
                  <span data-feedback-marker="" className="ml-2 inline-block align-middle">
                    <PenSign right={status === "correct"} className={`size-6 ${status === "correct" ? "text-success" : "text-primary"}`} />
                    <span className="sr-only"> {status === "correct" ? "Вярно" : "Грешно"}</span>
                  </span>
                ) : null}
                {/* Seen as the pen loop around its letter. */}
                {feedback && isSelected ? <span className="sr-only"> Твоят отговор</span> : null}
              </span>
            </label>
          );
        })}
      </div>

      {feedback && selectedOptionId === null ? (
        <p className="mt-3 text-caption text-muted">Не си избрал отговор.</p>
      ) : null}
    </fieldset>
  );
}
