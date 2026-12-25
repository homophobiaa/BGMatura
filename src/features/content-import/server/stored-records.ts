import "server-only";
import type { Prisma } from "@/generated/prisma/client";

/** Everything an import compares, for each imported question of one source. */
export const importedQuestionInclude = {
  options: { orderBy: { position: "asc" } },
  topics: { select: { topicId: true } },
  works: { select: { workId: true } },
  passages: { select: { passageId: true }, orderBy: { position: "asc" } },
  provenance: true,
} satisfies Prisma.QuestionInclude;

type ImportedQuestion = Prisma.QuestionGetPayload<{ include: typeof importedQuestionInclude }>;

/** The parts of a question that an import writes, in the form `questionState` gives a stored one. */
export interface QuestionState {
  subject: string; type: string; prompt: string; assessmentMode: string; maximumPoints: number | null;
  explanation: string | null; referenceGuidance: string | null; rubric: unknown; acceptedAnswers: string[]; caseSensitive: boolean;
  options: string[]; correctOptionIndex: number | null; topicIds: string[]; workIds: string[]; passageIds: string[]; imageId: string | null;
  provenance: ProvenanceState | null;
}

export interface ProvenanceState {
  origin: string; attribution: string | null; sourceReference: string | null; editorName: string | null; reviewStatus: string; reviewNotes: string | null;
}

function provenanceState({ origin, attribution, sourceReference, editorName, reviewStatus, reviewNotes }: ProvenanceState): ProvenanceState {
  return { origin, attribution, sourceReference, editorName, reviewStatus, reviewNotes };
}

export function questionState(question: ImportedQuestion): QuestionState {
  const correctOptionIndex = question.options.findIndex(({ id }) => id === question.correctOptionId);
  return {
    subject: question.subject, type: question.type, prompt: question.prompt, assessmentMode: question.assessmentMode,
    maximumPoints: question.maximumPoints?.toNumber() ?? null, explanation: question.explanation, referenceGuidance: question.referenceGuidance,
    rubric: question.rubric, acceptedAnswers: question.acceptedAnswers, caseSensitive: question.caseSensitive,
    options: question.options.map(({ text }) => text), correctOptionIndex: correctOptionIndex === -1 ? null : correctOptionIndex,
    topicIds: question.topics.map(({ topicId }) => topicId).sort(), workIds: question.works.map(({ workId }) => workId).sort(),
    passageIds: question.passages.map(({ passageId }) => passageId), imageId: question.imageId,
    provenance: question.provenance && provenanceState(question.provenance),
  };
}

export function passageState(passage: ProvenanceState & { title: string; subject: string; content: unknown; imageId: string | null }) {
  return { title: passage.title, subject: passage.subject, content: passage.content, imageId: passage.imageId, provenance: provenanceState(passage) };
}

export interface WorkNotes {
  title: string; authorId: string; topicId: string | null; genre: string | null; creationContext: string | null; composition: string | null;
  titleMeaning: string | null; importantIdeas: string[]; sourceReference: string | null;
}

/** Only what the package supplies. An editor's own summary or themes do not count as a change to the imported notes. */
export function workState({ title, authorId, topicId, genre, creationContext, composition, titleMeaning, importantIdeas, sourceReference }: WorkNotes): WorkNotes {
  return { title, authorId, topicId, genre, creationContext, composition, titleMeaning, importantIdeas, sourceReference };
}
