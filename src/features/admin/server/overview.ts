import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import { getDatabase } from "@/server/database";
import type { EditorialKind } from "@/features/admin/learning-kind-labels";

export interface KindCount {
  readonly kind: EditorialKind;
  readonly published: number;
  readonly draft: number;
}

export interface RecentEdit {
  readonly kind: EditorialKind;
  readonly id: string;
  readonly label: string;
  readonly published: boolean;
  readonly updatedAt: Date;
}

export interface EditorialOverview {
  readonly counts: readonly KindCount[];
  readonly recent: readonly RecentEdit[];
  /** Aggregate activity only: how many attempts were started and finished, never who made them. */
  readonly activity: { readonly practiceStarted: number; readonly examsStarted: number; readonly completed: number };
}

const recentPerKind = 6;
const recentShown = 8;
const activityDays = 7;

type Row = { id: string; status: "DRAFT" | "PUBLISHED"; updatedAt: Date };

function toEdits(kind: EditorialKind, rows: readonly (Row & { label: string })[]): RecentEdit[] {
  return rows.map(({ id, label, status, updatedAt }) => ({ kind, id, label, published: status === "PUBLISHED", updatedAt }));
}

async function countByStatus(count: (status: "DRAFT" | "PUBLISHED") => Promise<number>) {
  const [published, draft] = await Promise.all([count("PUBLISHED"), count("DRAFT")]);
  return { published, draft };
}

/** What the admin start page shows: content totals by publication state, the latest edits and recent activity. */
export async function readEditorialOverview(database: PrismaClient = getDatabase(), now = new Date()): Promise<EditorialOverview> {
  const recentQuery = { orderBy: { updatedAt: "desc" as const }, take: recentPerKind };
  const since = new Date(now.getTime() - activityDays * 24 * 60 * 60 * 1000);

  const [authors, works, topics, lessons, questions, passages, exams] = await Promise.all([
    countByStatus((status) => database.author.count({ where: { status } })),
    countByStatus((status) => database.work.count({ where: { status } })),
    countByStatus((status) => database.topic.count({ where: { status } })),
    countByStatus((status) => database.lesson.count({ where: { status } })),
    countByStatus((status) => database.question.count({ where: { status } })),
    countByStatus((status) => database.passage.count({ where: { status } })),
    countByStatus((status) => database.exam.count({ where: { status } })),
  ]);

  const [recentAuthors, recentWorks, recentTopics, recentLessons, recentQuestions, recentPassages, recentExams] = await Promise.all([
    database.author.findMany({ ...recentQuery, select: { id: true, name: true, status: true, updatedAt: true } }),
    database.work.findMany({ ...recentQuery, select: { id: true, title: true, status: true, updatedAt: true } }),
    database.topic.findMany({ ...recentQuery, select: { id: true, title: true, status: true, updatedAt: true } }),
    database.lesson.findMany({ ...recentQuery, select: { id: true, title: true, status: true, updatedAt: true } }),
    database.question.findMany({ ...recentQuery, select: { id: true, prompt: true, status: true, updatedAt: true } }),
    database.passage.findMany({ ...recentQuery, select: { id: true, title: true, status: true, updatedAt: true } }),
    database.exam.findMany({ ...recentQuery, select: { id: true, title: true, status: true, updatedAt: true } }),
  ]);

  const recent = [
    ...toEdits("author", recentAuthors.map(({ name, ...row }) => ({ ...row, label: name }))),
    ...toEdits("work", recentWorks.map(({ title, ...row }) => ({ ...row, label: title }))),
    ...toEdits("topic", recentTopics.map(({ title, ...row }) => ({ ...row, label: title }))),
    ...toEdits("lesson", recentLessons.map(({ title, ...row }) => ({ ...row, label: title }))),
    ...toEdits("question", recentQuestions.map(({ prompt, ...row }) => ({ ...row, label: prompt }))),
    ...toEdits("passage", recentPassages.map(({ title, ...row }) => ({ ...row, label: title }))),
    ...toEdits("exam", recentExams.map(({ title, ...row }) => ({ ...row, label: title }))),
  ].toSorted((first, second) => second.updatedAt.getTime() - first.updatedAt.getTime()).slice(0, recentShown);

  const [practiceStarted, examsStarted, completed] = await Promise.all([
    database.attempt.count({ where: { mode: "PRACTICE", startedAt: { gte: since } } }),
    database.attempt.count({ where: { mode: "EXAM", startedAt: { gte: since } } }),
    database.attempt.count({ where: { completedAt: { gte: since } } }),
  ]);

  return {
    counts: [
      { kind: "author", ...authors }, { kind: "work", ...works }, { kind: "topic", ...topics },
      { kind: "lesson", ...lessons }, { kind: "question", ...questions }, { kind: "passage", ...passages }, { kind: "exam", ...exams },
    ],
    recent,
    activity: { practiceStarted, examsStarted, completed },
  };
}
