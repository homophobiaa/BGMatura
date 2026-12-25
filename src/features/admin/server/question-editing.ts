import "server-only";
import { z } from "zod";
import type { PrismaClient } from "@/generated/prisma/client";
import type { QuestionFormRecord } from "../components/question-form";
import type { ProvenanceState, QuestionEditorState } from "../question-draft";
import { publicImageColumns } from "@/features/images/server/content-images";
import { publicPassageLinks } from "@/features/passages/server/public-passages";
import { getDatabase } from "@/server/database";
import { questionListPageSize, type QuestionListFilters, type QuestionTypeValue } from "../question-list-filters";
import { requireAdmin } from "./authorization";

export type QuestionListItem = {
  id: string; prompt: string; type: QuestionTypeValue; assessmentMode: "OBJECTIVE" | "SELF_REVIEW" | "UNGRADED";
  status: "DRAFT" | "PUBLISHED"; updatedAt: string; topics: string[];
  /** Points of an objective question; null for written answers, which get no automatic score. */
  maximumPoints: number | null;
};

/** Editor list of bank questions, newest change first. */
export async function listQuestions(filters: QuestionListFilters, requestHeaders: Headers, database?: PrismaClient) {
  await requireAdmin(requestHeaders);
  const connection = database ?? getDatabase();
  const where = {
    ...(filters.status === "all" ? {} : { status: filters.status }),
    ...(filters.type === "all" ? {} : { type: filters.type }),
    ...(filters.topicId ? { topics: { some: { topicId: filters.topicId } } } : {}),
    ...(filters.query ? { prompt: { contains: filters.query, mode: "insensitive" as const } } : {}),
  };
  const total = await connection.question.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / questionListPageSize));
  const page = Math.min(filters.page, pageCount);
  const records = await connection.question.findMany({
    where, orderBy: [{ updatedAt: "desc" }, { id: "asc" }], skip: (page - 1) * questionListPageSize, take: questionListPageSize,
    select: { id: true, prompt: true, type: true, assessmentMode: true, status: true, updatedAt: true, maximumPoints: true, topics: { select: { topic: { select: { title: true } } } } },
  });
  const items: QuestionListItem[] = records.map((record) => ({
    id: record.id, prompt: record.prompt, type: record.type, assessmentMode: record.assessmentMode, status: record.status,
    updatedAt: record.updatedAt.toISOString(), topics: record.topics.map(({ topic }) => topic.title),
    maximumPoints: record.maximumPoints?.toNumber() ?? null,
  }));
  return { items, total, page, pageCount };
}

/**
 * The full saved question for its editor and its protected preview, including the
 * answer key and guidance. Only admins reach this, and it never feeds a public page.
 */
export async function readQuestionForEditor(id: string, requestHeaders: Headers, database?: PrismaClient) {
  await requireAdmin(requestHeaders);
  return (database ?? getDatabase()).question.findUnique({
    where: { id },
    include: {
      options: { orderBy: { position: "asc" } },
      topics: { select: { topicId: true } },
      works: { select: { workId: true } },
      passages: publicPassageLinks,
      image: { select: publicImageColumns },
      provenance: true,
      source: { select: { title: true } },
    },
  });
}

export type WorkOption = { id: string; title: string; status: "DRAFT" | "PUBLISHED" };

export async function listWorkOptions(requestHeaders: Headers, database?: PrismaClient): Promise<WorkOption[]> {
  await requireAdmin(requestHeaders);
  return (database ?? getDatabase()).work.findMany({ orderBy: [{ title: "asc" }, { id: "asc" }], select: { id: true, title: true, status: true } });
}

type StoredProvenance = { [Field in keyof ProvenanceState]: ProvenanceState[Field] | null };

/** The stored origin and review as plain form text. A record without them starts as unreviewed original work. */
export function toProvenanceState(provenance: StoredProvenance | null): ProvenanceState {
  return {
    origin: provenance?.origin ?? "ORIGINAL",
    editorName: provenance?.editorName ?? "",
    attribution: provenance?.attribution ?? "",
    sourceReference: provenance?.sourceReference ?? "",
    reviewNotes: provenance?.reviewNotes ?? "",
    reviewStatus: provenance?.reviewStatus ?? "UNREVIEWED",
  };
}

/** Which package an imported record came from; null for records written here. */
export function toImportedFrom(record: { source: { title: string } | null; externalId: string | null; sourceVersion: string | null }) {
  return record.source && record.externalId && record.sourceVersion
    ? { title: record.source.title, externalId: record.externalId, version: record.sourceVersion }
    : null;
}

type EditorQuestion = NonNullable<Awaited<ReturnType<typeof readQuestionForEditor>>>;

const rubricSchema = z.array(z.object({ id: z.string(), description: z.string(), indicativePoints: z.number().optional() }));

/** Converts the saved question into the editor's plain working state. */
export function toQuestionFormRecord(question: EditorQuestion): QuestionFormRecord {
  const rubric = rubricSchema.safeParse(question.rubric);
  const correctIndex = question.options.findIndex((option) => option.id === question.correctOptionId);
  const state: QuestionEditorState = {
    subject: question.subject,
    type: question.type,
    assessmentMode: question.assessmentMode,
    prompt: question.prompt,
    maximumPoints: question.maximumPoints === null ? "" : question.maximumPoints.toNumber().toLocaleString("bg-BG", { useGrouping: false, maximumFractionDigits: 2 }),
    explanation: question.explanation ?? "",
    acceptedAnswersText: question.acceptedAnswers.join("\n"),
    caseSensitive: question.caseSensitive,
    options: question.options.map((option, index) => ({ key: `saved-${index}`, text: option.text })),
    correctOptionKey: correctIndex === -1 ? null : `saved-${correctIndex}`,
    referenceGuidance: question.referenceGuidance ?? "",
    rubric: (rubric.success ? rubric.data : []).map((criterion, index) => ({
      key: `saved-${index}`, id: criterion.id, description: criterion.description,
      indicativePoints: criterion.indicativePoints === undefined ? "" : criterion.indicativePoints.toLocaleString("bg-BG", { useGrouping: false }),
    })),
    topicIds: question.topics.map(({ topicId }) => topicId),
    workIds: question.works.map(({ workId }) => workId),
    passageIds: question.passages.map(({ passage }) => passage.id),
    image: question.image,
    provenance: toProvenanceState(question.provenance),
  };
  return { id: question.id, status: question.status, updatedAt: question.updatedAt.toISOString(), state, importedFrom: toImportedFrom(question) };
}
