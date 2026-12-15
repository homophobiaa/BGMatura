import { translateEditorialMessage } from "./editorial-messages";
import { parsePoints } from "./question-draft";
import type { QuestionTypeValue } from "./question-list-filters";

/**
 * Plain working state of the curated exam editor and the pure rules the editor shows
 * while an editor works. The server (`src/features/exams/server/editorial.ts` and
 * `availability.ts`) stays the authority: these checks only explain, early and next to
 * the right row, what saving or publishing would report.
 */

export const examClassifications = ["ORIGINAL", "ADAPTED", "OFFICIAL"] as const;
export type ExamClassification = (typeof examClassifications)[number];

/** Public labels: students see the classification of a published exam. */
export const examClassificationLabels: Record<ExamClassification, string> = {
  ORIGINAL: "Авторска пробна матура",
  ADAPTED: "Адаптирана по източник",
  OFFICIAL: "Официален минал вариант",
};

export type ExamVerification = "UNVERIFIED" | "CONDITIONAL" | "VERIFIED";

export const examVerificationLabels: Record<ExamVerification, string> = {
  UNVERIFIED: "Непроверено разпределение",
  CONDITIONAL: "Условно проверено разпределение",
  VERIFIED: "Проверено разпределение",
};

export type AssessmentModeValue = "OBJECTIVE" | "SELF_REVIEW" | "UNGRADED";
export type PublicationStatusValue = "DRAFT" | "PUBLISHED";

/** One position of the configuration's blueprint, in exam order. */
export type BlueprintSlot = { sectionIndex: number; type: QuestionTypeValue; points: number };

export type BlueprintSection = { durationMinutes: number; tasks: { type: QuestionTypeValue; count: number; points: number }[] };

/**
 * An exam configuration as the editor shows it. `reviewer` and `gaps` are internal
 * editorial notes; `sources` and `checkedOn` are shown to students with a published exam.
 */
export type ExamConfigurationChoice = {
  id: string;
  targetYear: number;
  session: string;
  version: number;
  verification: ExamVerification;
  /** False when the stored blueprint does not pass the server's format checks. */
  valid: boolean;
  sections: BlueprintSection[];
  slots: BlueprintSlot[];
  durationMinutes: number;
  maximumPoints: number;
  passingPoints: number | null;
  sources: string[];
  checkedOn: string | null;
  reviewer: string | null;
  gaps: string[];
};

export function configurationLabel(configuration: Pick<ExamConfigurationChoice, "targetYear" | "session" | "version">): string {
  return `${configuration.targetYear} · ${configuration.session} · версия ${configuration.version}`;
}

/** What the editor needs to know about a linked bank question. Never the answer key. */
export type ExamQuestionSummary = {
  id: string;
  prompt: string;
  type: QuestionTypeValue;
  assessmentMode: AssessmentModeValue;
  status: PublicationStatusValue;
  topics: string[];
  maximumPoints: number | null;
  /** The bank question was edited after this exam was last saved. */
  changedSinceExamSave: boolean;
};

/** `points` is the text the editor typed, with a decimal comma or point. */
export type ExamQuestionEntry = { question: ExamQuestionSummary; points: string };

export type ExamEditorState = {
  title: string;
  description: string;
  classification: ExamClassification;
  attribution: string;
  configurationId: string;
  questions: ExamQuestionEntry[];
};

/** Problems keyed by field path (`title`, `questions`, `questions.2.points`) with the services' English messages. */
export type ExamProblems = Readonly<Record<string, readonly string[]>>;

export type ExamFormRecord = {
  id: string;
  status: PublicationStatusValue;
  updatedAt: string;
  state: ExamEditorState;
  /** Readiness of the saved version, from the same check publishing runs. Empty when it can be published. */
  readiness: ExamProblems;
};

export function emptyExamState(configurationId: string): ExamEditorState {
  return { title: "", description: "", classification: "ORIGINAL", attribution: "", configurationId, questions: [] };
}

export function formatPoints(points: number): string {
  return points.toLocaleString("bg-BG", { useGrouping: false, maximumFractionDigits: 2 });
}

/** Hundredths keep decimal allocations exact when they are compared or added. */
function pointUnits(points: number): number {
  return Math.round(points * 100);
}

/** A Bulgarian hint for an allocation the server would reject, or null when it is acceptable. */
export function pointsProblem(value: string): string | null {
  const points = parsePoints(value);
  if (!Number.isFinite(points)) return "Въведи точки, например 2 или 1,5.";
  if (points < 0) return "Точките не може да са отрицателни.";
  if (points > 9999.99) return "Най-много 9999,99 точки.";
  if (pointUnits(points) / 100 !== points) return "Най-много два знака след запетаята.";
  return null;
}

/** The save payload for `POST /api/admin/exams` with `operation: "save"`. */
export function buildExamDraft(state: ExamEditorState): Record<string, unknown> {
  const attribution = state.attribution.trim();
  return {
    title: state.title,
    description: state.description,
    classification: state.classification,
    attribution: attribution ? attribution : null,
    configurationId: state.configurationId,
    // An unparsable allocation is sent as null so the server reports it on that row.
    questions: state.questions.map(({ question, points }) => {
      const parsed = parsePoints(points);
      return { questionId: question.id, points: Number.isFinite(parsed) ? parsed : null };
    }),
  };
}

/** Points suggested for a question added at `position`: the blueprint's, otherwise the question's own. */
export function suggestedPoints(question: ExamQuestionSummary, slot: BlueprintSlot | undefined): string {
  if (slot) return formatPoints(slot.points);
  return formatPoints(question.maximumPoints ?? 0);
}

export function moveEntry<T>(entries: readonly T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= entries.length || to >= entries.length) return [...entries];
  const next = [...entries];
  const [moved] = next.splice(from, 1);
  if (moved !== undefined) next.splice(to, 0, moved);
  return next;
}

export type PositionCheck =
  | { kind: "matches"; slot: BlueprintSlot }
  | { kind: "type-mismatch"; slot: BlueprintSlot }
  | { kind: "points-mismatch"; slot: BlueprintSlot }
  | { kind: "beyond-blueprint" };

/** Compares each selected question with the blueprint position it occupies. */
export function checkPositions(entries: readonly ExamQuestionEntry[], slots: readonly BlueprintSlot[]): PositionCheck[] {
  return entries.map((entry, index) => {
    const slot = slots[index];
    if (!slot) return { kind: "beyond-blueprint" };
    if (slot.type !== entry.question.type) return { kind: "type-mismatch", slot };
    const points = parsePoints(entry.points);
    if (!Number.isFinite(points) || pointUnits(points) !== pointUnits(slot.points)) return { kind: "points-mismatch", slot };
    return { kind: "matches", slot };
  });
}

export type ExamTotals = {
  /** Points the server grades automatically. */
  objectivePoints: number;
  objectiveCount: number;
  /** Written answers get no automatic score; their allocation is shown, never scored. */
  writtenCount: number;
  writtenAllocatedPoints: number;
  hasInvalidPoints: boolean;
};

export function examTotals(entries: readonly ExamQuestionEntry[]): ExamTotals {
  let objectiveUnits = 0;
  let writtenUnits = 0;
  let objectiveCount = 0;
  let writtenCount = 0;
  let hasInvalidPoints = false;
  for (const { question, points } of entries) {
    const valid = pointsProblem(points) === null;
    if (!valid) hasInvalidPoints = true;
    const units = valid ? pointUnits(parsePoints(points)) : 0;
    if (question.assessmentMode === "OBJECTIVE") {
      objectiveCount++;
      objectiveUnits += units;
    } else {
      writtenCount++;
      writtenUnits += units;
    }
  }
  return { objectivePoints: objectiveUnits / 100, objectiveCount, writtenCount, writtenAllocatedPoints: writtenUnits / 100, hasInvalidPoints };
}

/** Sets every allocation that has a blueprint position to that position's points. */
export function applyBlueprintPoints(entries: readonly ExamQuestionEntry[], slots: readonly BlueprintSlot[]): ExamQuestionEntry[] {
  return entries.map((entry, index) => {
    const slot = slots[index];
    return slot ? { ...entry, points: formatPoints(slot.points) } : entry;
  });
}

const fieldLabels: Record<string, string> = {
  title: "Заглавие",
  description: "Описание",
  classification: "Вид",
  attribution: "Източник",
  configurationId: "Конфигурация",
  questions: "Въпроси",
};

/** Index of the exam question a field path refers to (`questions.2.points` → 2), or null. */
export function questionIndexOf(path: string): number | null {
  const match = /^questions\.(\d+)(?:\.|$)/.exec(path);
  return match?.[1] === undefined ? null : Number(match[1]);
}

export type ExamProblemGroup = { key: string; label: string; messages: string[] };

/**
 * Groups problems for display: exam fields first, then questions in exam order,
 * each with a Bulgarian label and translated messages.
 */
export function examProblemGroups(problems: ExamProblems): ExamProblemGroup[] {
  const groups = new Map<string, ExamProblemGroup>();
  for (const [path, messages] of Object.entries(problems)) {
    const index = questionIndexOf(path);
    const key = index === null ? path.split(".")[0] ?? path : `questions.${index}`;
    const label = index === null ? fieldLabels[key] ?? "Матура" : `Въпрос ${index + 1}`;
    const group = groups.get(key) ?? { key, label, messages: [] };
    for (const message of messages.map(translateEditorialMessage)) {
      if (!group.messages.includes(message)) group.messages.push(message);
    }
    groups.set(key, group);
  }
  const fieldOrder = Object.keys(fieldLabels);
  const rank = (key: string) => {
    const index = questionIndexOf(key);
    if (index !== null) return fieldOrder.length + index;
    const position = fieldOrder.indexOf(key);
    return position === -1 ? fieldOrder.length - 0.5 : position;
  };
  return [...groups.values()].sort((left, right) => rank(left.key) - rank(right.key));
}
