"use client";

import { Clock, KeyRound } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { MultipleChoiceAnswer } from "@/features/questions/components/MultipleChoiceAnswer";
import { QuestionNavigator } from "@/features/questions/components/QuestionNavigator";
import { WrittenAnswer } from "@/features/questions/components/WrittenAnswer";
import { formatPoints, type AssessmentModeValue, type PublicationStatusValue } from "../exam-draft";
import { ContentImageFigure } from "@/features/images/components/content-image";
import { toQuestionImage, type ContentImage } from "@/features/images/image";
import { QuestionBesidePassages } from "@/features/passages/components/passage-panel";
import type { Passage } from "@/features/passages/passage";
import type { Question } from "@/features/questions/types";

/** One question of the protected preview. The key fields are for editors only. */
export type ExamPreviewItem = {
  question: Question;
  passages: Passage[];
  image: ContentImage | null;
  points: number;
  assessmentMode: AssessmentModeValue;
  status: PublicationStatusValue;
  sectionLabel: string | null;
  correctOptionText: string | null;
  acceptedAnswers: string[];
  caseSensitive: boolean;
  explanation: string;
  referenceGuidance: string;
};

function formatClock(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = String(minutes % 60).padStart(2, "0");
  return `${hours}:${rest}:00`;
}

/**
 * Walks through the saved exam with the student answer controls. Answers live only in
 * this component's state: nothing starts an attempt, saves, grades, or records a result.
 */
export function ExamPreview({ items, durationMinutes }: { items: ExamPreviewItem[]; durationMinutes: number }) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showKey, setShowKey] = useState(false);
  const item = items[index];

  if (!item) return <p>Матурата още няма въпроси.</p>;
  const { question } = item;
  const passageLinks = items.map(({ passages }) => ({ passageIds: passages.map(({ id }) => id) }));
  const answer = answers[question.id] ?? "";
  const setAnswer = (value: string) => setAnswers((current) => ({ ...current, [question.id]: value }));
  const objective = item.assessmentMode === "OBJECTIVE";

  return <div className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)] lg:items-start">
    <div className="space-y-4 lg:sticky lg:top-4">
      <div className="flex items-start gap-3 rounded-lg bg-surface-card p-4 text-ink">
        <Clock aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
        <div>
          <p className="text-label">Оставащо време</p>
          <p className="font-serif text-display-md tabular-nums">{formatClock(durationMinutes)}</p>
          <p className="text-caption text-muted">В прегледа таймерът не тече.</p>
        </div>
      </div>
      <div className="rounded-lg bg-surface-soft p-4">
        <QuestionNavigator items={items.map(({ question: { id } }) => ({ id, answered: Boolean(answers[id]?.trim()) }))}
          currentIndex={index} onNavigate={(next) => { setIndex(next); setShowKey(false); }} />
      </div>
    </div>

    <QuestionBesidePassages questions={passageLinks} index={index} passages={item.passages} nouns={{ one: "въпрос", many: "въпроси" }}>
      <section aria-labelledby="preview-question-heading" className="space-y-4 rounded-lg bg-surface-card p-4 md:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="preview-question-heading" className="text-title font-sans">Въпрос {index + 1}</h2>
          <p className="text-caption text-muted">
            {item.sectionLabel && <>{item.sectionLabel} · </>}
            {objective ? `${formatPoints(item.points)} т.` : "Писмен отговор, без автоматичен резултат"}
          </p>
        </div>
        {item.status === "DRAFT" && <p className="text-caption text-warning">Този въпрос е чернова в банката и няма да се покаже на учениците.</p>}

        {item.image && <ContentImageFigure key={item.image.id} image={toQuestionImage(item.image, showKey)} />}
        {question.type === "multiple-choice"
          ? <MultipleChoiceAnswer question={question} selectedOptionId={answer || null} onSelect={setAnswer} />
          : <WrittenAnswer question={question} value={answer} onChange={setAnswer} />}

        <div className="border-t border-hairline pt-4">
          <Button type="button" variant="secondary" aria-expanded={showKey} aria-controls="preview-key" onClick={() => setShowKey(!showKey)}>
            <KeyRound aria-hidden="true" />{showKey ? "Скрий ключа" : "Покажи ключа"}
          </Button>
          {showKey && <div id="preview-key" className="mt-4 space-y-2 rounded-md border border-hairline bg-canvas p-4 transition-opacity duration-(--duration-base) ease-enter starting:opacity-0">
            <p className="text-label">Ключ (вижда се само в редакторския преглед)</p>
            <p>Точки по разпределение: {formatPoints(item.points)}{objective ? "" : " (не се оценяват автоматично)"}</p>
            {question.type === "multiple-choice" && <p>Верен отговор: {item.correctOptionText ?? "не е отбелязан"}</p>}
            {question.type === "short-response" && objective && <p>Приемливи отговори: {item.acceptedAnswers.length ? item.acceptedAnswers.join("; ") : "няма"}{item.caseSensitive ? " (различават се главни и малки букви)" : ""}</p>}
            {objective && <p className="whitespace-pre-wrap">Обяснение: {item.explanation || "не е попълнено"}</p>}
            {!objective && <p className="whitespace-pre-wrap">Насоки: {item.referenceGuidance || "не са попълнени"}</p>}
          </div>}
        </div>
      </section>
    </QuestionBesidePassages>
  </div>;
}
