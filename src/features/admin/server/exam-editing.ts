import "server-only";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { checkExamAvailability, examWithQuestions } from "@/features/exams/server/availability";
import { blueprintTotals, parseExamConfiguration } from "@/features/exams/server/configuration";
import { publishedTopicIds } from "@/features/topics/server/visibility";
import type { ContentImage } from "@/features/images/image";
import type { Passage } from "@/features/passages/passage";
import { publicPassageLinks, toPublicPassages } from "@/features/passages/server/public-passages";
import type { Question } from "@/features/questions/types";
import { getDatabase } from "@/server/database";
import type { BlueprintSlot, ExamClassification, ExamConfigurationChoice, ExamFormRecord, ExamProblems, ExamQuestionSummary, ExamVerification } from "../exam-draft";
import { formatPoints } from "../exam-draft";
import { examListPageSize, type ExamListFilters } from "../exam-list-filters";
import { requireAdmin } from "./authorization";

/**
 * Admin-only reads for the curated exam editor, list and preview. Writes stay in
 * `src/features/exams/server/editorial.ts` behind `POST /api/admin/exams`.
 * Publication readiness always comes from `checkExamAvailability`, the same check
 * that publishing and public starts run, so the editor never has its own rules.
 */

type StoredConfiguration = { id: string; targetYear: number; session: string; version: number; verification: ExamVerification; blueprint: Prisma.JsonValue };

function toConfigurationChoice(stored: StoredConfiguration): ExamConfigurationChoice {
  const { id, ...fields } = stored;
  const parsed = parseExamConfiguration(fields);
  const common = { id, targetYear: stored.targetYear, session: stored.session, version: stored.version, verification: stored.verification };
  if (!parsed.success) {
    return { ...common, valid: false, sections: [], slots: [], durationMinutes: 0, maximumPoints: 0, passingPoints: null, sources: [], checkedOn: null, reviewer: null, gaps: [] };
  }
  const { blueprint } = parsed.data;
  const slots: BlueprintSlot[] = blueprint.sections.flatMap((section, sectionIndex) => section.tasks.flatMap((task) =>
    Array.from({ length: task.count }, () => ({ sectionIndex, type: task.type, points: task.points }))));
  const totals = blueprintTotals(blueprint);
  return {
    ...common, valid: true, sections: blueprint.sections, slots,
    durationMinutes: totals.durationMinutes, maximumPoints: totals.maximumPoints, passingPoints: blueprint.passingPoints,
    sources: blueprint.sources, checkedOn: blueprint.checkedOn, reviewer: blueprint.reviewer, gaps: blueprint.gaps,
  };
}

const configurationSelect = { id: true, targetYear: true, session: true, version: true, verification: true, blueprint: true } as const;

/** Every stored configuration, newest target year first, for the editor's configuration choice. */
export async function listExamConfigurationChoices(requestHeaders: Headers, database?: PrismaClient): Promise<ExamConfigurationChoice[]> {
  await requireAdmin(requestHeaders);
  const configurations = await (database ?? getDatabase()).examConfiguration.findMany({
    orderBy: [{ targetYear: "desc" }, { session: "asc" }, { version: "desc" }],
    select: configurationSelect,
  });
  return configurations.map(toConfigurationChoice);
}

export type ExamListItem = {
  id: string;
  title: string;
  status: "DRAFT" | "PUBLISHED";
  classification: ExamClassification;
  updatedAt: string;
  configuration: { targetYear: number; session: string; version: number; verification: ExamVerification };
  questionCount: number;
  /** Positions in the blueprint, or null when the configuration cannot be read. */
  blueprintTaskCount: number | null;
  readiness: ExamProblems;
};

/** Editor list of curated exams, newest change first, with stable pagination and readiness. */
export async function listExams(filters: ExamListFilters, requestHeaders: Headers, database?: PrismaClient) {
  await requireAdmin(requestHeaders);
  const connection = database ?? getDatabase();
  const where: Prisma.ExamWhereInput = {
    ...(filters.status === "all" ? {} : { status: filters.status }),
    ...(filters.targetYear === null ? {} : { configuration: { targetYear: filters.targetYear } }),
    ...(filters.query ? { title: { contains: filters.query, mode: "insensitive" } } : {}),
  };
  const total = await connection.exam.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / examListPageSize));
  const page = Math.min(filters.page, pageCount);
  const [exams, visibleTopics, years] = await Promise.all([
    connection.exam.findMany({
      where, orderBy: [{ updatedAt: "desc" }, { id: "asc" }], skip: (page - 1) * examListPageSize, take: examListPageSize,
      include: examWithQuestions,
    }),
    publishedTopicIds(connection),
    connection.examConfiguration.findMany({ distinct: ["targetYear"], orderBy: { targetYear: "desc" }, select: { targetYear: true } }),
  ]);
  const items: ExamListItem[] = exams.map((exam) => {
    const availability = checkExamAvailability(exam, visibleTopics);
    return {
      id: exam.id, title: exam.title, status: exam.status, classification: exam.classification, updatedAt: exam.updatedAt.toISOString(),
      configuration: {
        targetYear: exam.configuration.targetYear, session: exam.configuration.session,
        version: exam.configuration.version, verification: exam.configuration.verification,
      },
      questionCount: exam.questions.length,
      blueprintTaskCount: availability.totals?.taskCount ?? null,
      readiness: availability.problems,
    };
  });
  return { items, total, page, pageCount, targetYears: years.map(({ targetYear }) => targetYear) };
}

const editorInclude = {
  // The same configuration fields as `examWithQuestions`: the availability check parses them strictly.
  configuration: examWithQuestions.configuration,
  questions: {
    orderBy: { position: "asc" },
    include: { question: { include: {
      ...examWithQuestions.questions.include.question.include,
      topics: { select: { topicId: true, topic: { select: { title: true } } } },
      passages: publicPassageLinks,
    } } },
  },
} satisfies Prisma.ExamInclude;

async function readExamWithQuestions(id: string, database: PrismaClient) {
  const exam = await database.exam.findUnique({ where: { id }, include: editorInclude });
  if (!exam) return null;
  const availability = checkExamAvailability(exam, await publishedTopicIds(database));
  return { exam, availability };
}

/** The saved exam as the editor's working state, with summaries of its bank questions (no answer keys). */
export async function readExamForEditor(id: string, requestHeaders: Headers, database?: PrismaClient): Promise<ExamFormRecord | null> {
  await requireAdmin(requestHeaders);
  const found = await readExamWithQuestions(id, database ?? getDatabase());
  if (!found) return null;
  const { exam, availability } = found;
  return {
    id: exam.id,
    status: exam.status,
    updatedAt: exam.updatedAt.toISOString(),
    readiness: availability.problems,
    state: {
      title: exam.title,
      description: exam.description,
      classification: exam.classification,
      attribution: exam.attribution ?? "",
      configurationId: exam.configurationId,
      questions: exam.questions.map(({ question, points }) => {
        const summary: ExamQuestionSummary = {
          id: question.id, prompt: question.prompt, type: question.type, assessmentMode: question.assessmentMode, status: question.status,
          topics: question.topics.map(({ topic }) => topic.title),
          maximumPoints: question.maximumPoints?.toNumber() ?? null,
          changedSinceExamSave: question.updatedAt > exam.updatedAt,
        };
        return { question: summary, points: formatPoints(points.toNumber()) };
      }),
    },
  };
}

/** One exam question for the protected preview, including the key that only editors see. */
export type ExamPreviewQuestion = {
  question: Question;
  passages: Passage[];
  image: ContentImage | null;
  points: number;
  assessmentMode: ExamQuestionSummary["assessmentMode"];
  status: ExamQuestionSummary["status"];
  sectionIndex: number | null;
  correctOptionText: string | null;
  acceptedAnswers: string[];
  caseSensitive: boolean;
  explanation: string;
  referenceGuidance: string;
};

export type ExamPreview = {
  id: string;
  title: string;
  description: string;
  status: "DRAFT" | "PUBLISHED";
  classification: ExamClassification;
  attribution: string | null;
  configuration: ExamConfigurationChoice;
  questions: ExamPreviewQuestion[];
  readiness: ExamProblems;
  objectiveMaximumPoints: number;
  writtenCount: number;
};

function presentation(question: { id: string; type: ExamQuestionSummary["type"]; prompt: string; options: { id: string; text: string; position: number }[] }): Question {
  switch (question.type) {
    case "MULTIPLE_CHOICE": return {
      id: question.id, type: "multiple-choice", prompt: question.prompt,
      options: [...question.options].sort((left, right) => left.position - right.position).map(({ id, text }) => ({ id, text })),
    };
    case "SHORT_RESPONSE": return { id: question.id, type: "short-response", prompt: question.prompt };
    case "EXTENDED_RESPONSE": return { id: question.id, type: "extended-response", prompt: question.prompt };
    case "ARGUMENTATIVE_WRITING": return { id: question.id, type: "argumentative-writing", prompt: question.prompt };
  }
}

/** The saved exam as students would meet it, plus the editor-only key. Nothing here starts an attempt. */
export async function readExamForPreview(id: string, requestHeaders: Headers, database?: PrismaClient): Promise<ExamPreview | null> {
  await requireAdmin(requestHeaders);
  const found = await readExamWithQuestions(id, database ?? getDatabase());
  if (!found) return null;
  const { exam, availability } = found;
  const configuration = toConfigurationChoice({ id: exam.configurationId, ...exam.configuration });
  return {
    id: exam.id, title: exam.title, description: exam.description, status: exam.status,
    classification: exam.classification, attribution: exam.attribution,
    configuration, readiness: availability.problems,
    objectiveMaximumPoints: availability.objectiveMaximumPoints, writtenCount: availability.writtenCount,
    questions: exam.questions.map(({ question, points }, index) => ({
      question: presentation(question),
      passages: toPublicPassages(question.passages),
      image: question.image,
      points: points.toNumber(),
      assessmentMode: question.assessmentMode,
      status: question.status,
      sectionIndex: configuration.slots[index]?.sectionIndex ?? null,
      correctOptionText: question.options.find((option) => option.id === question.correctOptionId)?.text ?? null,
      acceptedAnswers: question.acceptedAnswers,
      caseSensitive: question.caseSensitive,
      explanation: question.explanation ?? "",
      referenceGuidance: question.referenceGuidance ?? "",
    })),
  };
}
