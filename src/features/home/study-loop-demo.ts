import type { MultipleChoiceQuestion } from "@/features/questions/types";
import type { NavigatorItem } from "@/features/questions/components/QuestionNavigator";
import type { SelfReviewCriterion } from "@/features/questions/components/WrittenSelfReview";

/**
 * Synthetic demo data for the homepage previews (issues #183 and #230). None of it comes from the
 * question bank, none of it is exam material, and every place that shows it is labelled
 * „Демо“. The single "answer key" below exists only to show what feedback looks like; it is not
 * a key to any real question.
 */

export const demoQuestion: MultipleChoiceQuestion = {
  id: "demo-question",
  type: "multiple-choice",
  prompt: "Кой е авторът на романа „Под игото“?",
  options: [
    { id: "demo-option-vazov", text: "Иван Вазов" },
    { id: "demo-option-aleko", text: "Алеко Константинов" },
    { id: "demo-option-elin-pelin", text: "Елин Пелин" },
    { id: "demo-option-yovkov", text: "Йордан Йовков" },
  ],
};

/** The option the imagined student chose. It is also the right one, so the feedback step shows „Вярно“. */
export const demoSelectedOptionId = "demo-option-vazov";

/** Demo feedback only. Real feedback is graded on the server and never built in the browser. */
export const demoFeedback = { correctOptionId: "demo-option-vazov" } as const;

export const demoExplanation = "„Под игото“ е роман на Иван Вазов за живота в едно българско градче в навечерието на Априлското въстание.";

export const demoLesson = {
  context: "Литература · Иван Вазов",
  title: "„Под игото“",
  summary: "Роман за всекидневието и надеждите на хората в Бяла черква преди Априлското въстание.",
  themes: ["Възраждане", "Свобода", "Общност"],
} as const;

/** Time left in the demo exam when the clock starts. It does not suggest how long the real exam is. */
export const demoRemainingMs = (1 * 60 * 60 + 12 * 60 + 40) * 1000;

/** The demo question is the third of eight; the first three have an answer. */
export const demoExamItems: readonly NavigatorItem[] = Array.from({ length: 8 }, (_, index) => ({
  id: `demo-exam-question-${index + 1}`,
  answered: index < 3,
}));

export const demoExamCurrentIndex = 2;

export const demoSelfReview = {
  prompt: "Как „Под игото“ показва промяната в хората преди въстанието? Отговори кратко.",
  submittedText: "Романът започва с обикновени вечери и разговори в Бяла черква. Постепенно идеята за свобода обединява хората и ги прави смели.",
  referenceGuidance: "Добрият отговор назовава конкретни епизоди от романа и обяснява как те показват промяната в настроението на хората.",
  rubric: [
    { id: "demo-criterion-episodes", description: "Позовава се на конкретни епизоди от творбата." },
    { id: "demo-criterion-thesis", description: "Изразява ясна теза и я подкрепя с аргументи." },
  ] satisfies readonly SelfReviewCriterion[],
} as const;

/** The demo result shown in the homepage's review preview: points for the auto-graded tasks only. */
export const demoResult = {
  earnedPoints: 18,
  maximumPoints: 24,
  correctCount: 6,
  incorrectCount: 2,
  selfReviewCount: 2,
} as const;
