"use client";

import { MultipleChoiceAnswer } from "@/features/questions/components/MultipleChoiceAnswer";
import { WrittenSelfReview } from "@/features/questions/components/WrittenSelfReview";
import { cn } from "@/lib/utils";
import { formatPoints, isWrittenFeedback, outcomeLabels, questionOutcome, type AttemptQuestionView } from "../attempt-view";

/**
 * A question after the server accepted its answer: the locked answer, whether it was right
 * (only where the server graded it), the reference answer, and the explanation.
 * Written answers get self-review guidance and never a score.
 */
export function AnsweredQuestion({ item }: { item: AttemptQuestionView }) {
  const { question, answer, feedback, evaluation } = item;
  if (!answer || !feedback) return null;

  if (isWrittenFeedback(feedback)) {
    const status = evaluation?.status === "ungraded" ? "ungraded" : "self-review";
    return <WrittenSelfReview prompt={question.prompt} submittedText={"text" in answer ? answer.text : ""}
      status={status} referenceGuidance={feedback.referenceGuidance}
      rubric={feedback.rubric.map(({ id, description, indicativePoints }) => indicativePoints === undefined ? { id, description } : { id, description, indicativePoints })} />;
  }

  return <div className="space-y-5">
    {question.type === "multiple-choice" && answer.type === "multiple-choice"
      ? <MultipleChoiceAnswer question={question} selectedOptionId={answer.selectedOptionId} onSelect={() => undefined}
        {...(feedback.correctOptionId ? { feedback: { correctOptionId: feedback.correctOptionId } } : { disabled: true })} />
      : <div data-feedback-answer="" className="space-y-2">
        <p className="max-w-reading whitespace-pre-line font-serif text-display-md text-ink [overflow-wrap:anywhere]">{question.prompt}</p>
        <p className="text-caption text-muted">Твоят отговор</p>
        <p className="whitespace-pre-wrap font-hand text-note text-pen [overflow-wrap:anywhere]"><span className={cn(item.correct === true && "marked-right", item.correct === false && "marked-wrong")}>{"text" in answer ? answer.text : ""}</span></p>
      </div>}
    <div className="space-y-2">
      <OutcomeLine item={item} />
      {feedback.acceptedAnswers && feedback.acceptedAnswers.length > 0 && <p data-feedback-explanation="" className="text-body-lg text-ink">
        <span className="font-bold">{feedback.acceptedAnswers.length === 1 ? "Верен отговор: " : "Приемливи отговори: "}</span>
        {feedback.acceptedAnswers.join("; ")}
      </p>}
      {feedback.explanation.trim() && <div data-feedback-explanation="" className="max-w-reading">
        <p className="sr-only">Обяснение</p>
        <p className="whitespace-pre-wrap text-body-lg [overflow-wrap:anywhere]">{feedback.explanation}</p>
      </div>}
    </div>
  </div>;
}

/** The verdict as a teacher writes it under the answer. Points are shown only for server-scored answers. */
export function OutcomeLine({ item }: { item: AttemptQuestionView }) {
  const outcome = questionOutcome(item);
  const { evaluation } = item;
  if (outcome !== "correct" && outcome !== "incorrect") return <p data-feedback-marker="" className="font-hand text-note text-pen">{outcomeLabels[outcome]}</p>;
  return <p data-feedback-marker="" className="flex flex-wrap items-baseline gap-x-3">
    <span className={cn("font-hand text-[1.875rem] font-semibold leading-tight", outcome === "correct" ? "text-success" : "text-primary")}>{outcome === "correct" ? "Вярно" : "Грешно"}</span>
    {evaluation?.status === "scored" && <span className="text-caption text-muted">{formatPoints(evaluation.earnedPoints)} от {formatPoints(evaluation.maximumPoints)} т.</span>}
  </p>;
}
