import type { ContentImage } from "@/features/images/image";
import type { QuestionTypeValue } from "./question-list-filters";

/**
 * The question editor's working state and its conversion to the payload that
 * saveQuestionDraft validates. Only fields that belong to the chosen type and
 * assessment mode are sent, so the server's strict schema sees one clear variant.
 */
export type AssessmentModeValue = "OBJECTIVE" | "SELF_REVIEW" | "UNGRADED";
export type SubjectValue = "BULGARIAN_LANGUAGE" | "LITERATURE";
export type QuestionOrigin = "ORIGINAL" | "ADAPTED" | "OFFICIAL";
export type ReviewStatusValue = "UNREVIEWED" | "NEEDS_REVISION" | "REVIEWED";

/** Editing shape of the origin and review of a question or a passage. */
export type ProvenanceState = { origin: QuestionOrigin; editorName: string; attribution: string; sourceReference: string; reviewNotes: string; reviewStatus: ReviewStatusValue };

export const emptyProvenance: ProvenanceState = { origin: "ORIGINAL", editorName: "", attribution: "", sourceReference: "", reviewNotes: "", reviewStatus: "UNREVIEWED" };

export type EditableOption = { key: string; text: string };
export type EditableCriterion = { key: string; id: string; description: string; indicativePoints: string };

export type QuestionEditorState = {
  subject: SubjectValue;
  type: QuestionTypeValue;
  assessmentMode: AssessmentModeValue;
  prompt: string;
  maximumPoints: string;
  explanation: string;
  acceptedAnswersText: string;
  caseSensitive: boolean;
  options: EditableOption[];
  correctOptionKey: string | null;
  referenceGuidance: string;
  rubric: EditableCriterion[];
  topicIds: string[];
  workIds: string[];
  /** In the order the student reads them. */
  passageIds: string[];
  image: ContentImage | null;
  provenance: ProvenanceState;
};

/** Which assessment modes each type allows. Multiple choice is always objective; long writing never is. */
export const allowedAssessmentModes: Record<QuestionTypeValue, readonly AssessmentModeValue[]> = {
  MULTIPLE_CHOICE: ["OBJECTIVE"],
  SHORT_RESPONSE: ["OBJECTIVE", "SELF_REVIEW", "UNGRADED"],
  EXTENDED_RESPONSE: ["SELF_REVIEW", "UNGRADED"],
  ARGUMENTATIVE_WRITING: ["SELF_REVIEW", "UNGRADED"],
};

export function defaultAssessmentMode(type: QuestionTypeValue, current: AssessmentModeValue): AssessmentModeValue {
  const allowed = allowedAssessmentModes[type];
  return allowed.includes(current) ? current : allowed[0] ?? "OBJECTIVE";
}

const nullableText = (value: string) => value.trim() ? value.trim() : null;
const lines = (value: string) => value.split("\n").map((line) => line.trim()).filter(Boolean);

/** Bulgarian editors type decimal commas; the server expects a number. */
export function parsePoints(value: string): number {
  const normalized = value.trim().replace(",", ".");
  return normalized === "" ? Number.NaN : Number(normalized);
}

export function buildProvenance(provenance: ProvenanceState) {
  return {
    origin: provenance.origin,
    editorName: nullableText(provenance.editorName),
    attribution: nullableText(provenance.attribution),
    sourceReference: nullableText(provenance.sourceReference),
    reviewNotes: nullableText(provenance.reviewNotes),
    reviewStatus: provenance.reviewStatus,
  };
}

export function buildQuestionDraft(state: QuestionEditorState): Record<string, unknown> {
  const common = {
    subject: state.subject,
    type: state.type,
    prompt: state.prompt,
    topicIds: state.topicIds,
    workIds: state.subject === "LITERATURE" ? state.workIds : [],
    passageIds: state.passageIds,
    imageId: state.image?.id ?? null,
    provenance: buildProvenance(state.provenance),
  };
  const mode = defaultAssessmentMode(state.type, state.assessmentMode);
  if (mode === "OBJECTIVE") {
    const objective = { ...common, assessmentMode: mode, maximumPoints: parsePoints(state.maximumPoints), explanation: state.explanation };
    if (state.type === "MULTIPLE_CHOICE") {
      const correctIndex = state.options.findIndex((option) => option.key === state.correctOptionKey);
      return { ...objective, options: state.options.map((option) => ({ text: option.text })), correctOptionIndex: correctIndex === -1 ? null : correctIndex };
    }
    return { ...objective, acceptedAnswers: lines(state.acceptedAnswersText), caseSensitive: state.caseSensitive };
  }
  const rubric = state.rubric.map((criterion) => {
    const points = parsePoints(criterion.indicativePoints);
    return Number.isNaN(points)
      ? { id: criterion.id, description: criterion.description }
      : { id: criterion.id, description: criterion.description, indicativePoints: points };
  });
  return { ...common, assessmentMode: mode, referenceGuidance: state.referenceGuidance, rubric: rubric.length ? rubric : null };
}

/**
 * Publication checks report problem codes instead of field names. This maps each
 * form field to the server keys whose messages belong under it.
 */
export const questionFieldKeys: Record<string, readonly string[]> = {
  prompt: ["prompt", "prompt-missing"],
  maximumPoints: ["maximumPoints"],
  explanation: ["explanation", "explanation-missing"],
  options: ["options", "correctOptionIndex", "multiple-choice-needs-two-options", "multiple-choice-duplicate-options", "multiple-choice-correct-option-missing"],
  acceptedAnswers: ["acceptedAnswers", "short-response-needs-accepted-answers", "short-response-blank-accepted-answer"],
  referenceGuidance: ["referenceGuidance", "guidance-missing"],
  rubric: ["rubric", "rubric-malformed"],
  topicIds: ["topicIds", "topic-link-missing"],
  workIds: ["workIds"],
  passageIds: ["passageIds"],
  imageId: ["imageId", "image-reveals-answer"],
  reviewNotes: ["reviewNotes"],
  provenance: ["provenance", "source-missing", "editor-missing", "attribution-missing", "review-missing"],
};
