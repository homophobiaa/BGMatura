import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import { learningContentSchema } from "@/features/learning/content";
import { publicImageColumns } from "@/features/images/server/content-images";
import { getDatabase } from "@/server/database";
import type { PassageFormRecord } from "../components/passage-form";
import type { TopicOption } from "./learning-lists";
import { requireAdmin } from "./authorization";
import { toImportedFrom, toProvenanceState } from "./question-editing";

/** Admin-only reads for the passage list, editor and preview. Writes are in `src/features/passages/server/passage-editorial.ts`. */

const passagePageSize = 20;

export async function listPassages({ query, page }: { query: string; page: number }, requestHeaders: Headers, database?: PrismaClient) {
  await requireAdmin(requestHeaders);
  const connection = database ?? getDatabase();
  const where = query ? { title: { contains: query, mode: "insensitive" as const } } : {};
  const total = await connection.passage.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / passagePageSize));
  const currentPage = Math.min(Math.max(1, page), pageCount);
  const records = await connection.passage.findMany({
    where, orderBy: [{ updatedAt: "desc" }, { id: "asc" }], skip: (currentPage - 1) * passagePageSize, take: passagePageSize,
    select: { id: true, title: true, subject: true, status: true, _count: { select: { questions: true } } },
  });
  return { total, page: currentPage, pageCount, items: records.map(({ _count, ...record }) => ({ ...record, questionCount: _count.questions })) };
}

/** Choices for the question editor. Editors see drafts too. */
export async function listPassageOptions(requestHeaders: Headers, database?: PrismaClient): Promise<Omit<TopicOption, "parentId">[]> {
  await requireAdmin(requestHeaders);
  return (database ?? getDatabase()).passage.findMany({
    orderBy: [{ title: "asc" }, { id: "asc" }], select: { id: true, title: true, subject: true, status: true },
  });
}

export async function readPassageForEditor(id: string, requestHeaders: Headers, database?: PrismaClient): Promise<PassageFormRecord | null> {
  await requireAdmin(requestHeaders);
  const passage = await (database ?? getDatabase()).passage.findUnique({ where: { id }, include: { source: { select: { title: true } }, image: { select: publicImageColumns } } });
  if (!passage) return null;
  return {
    id: passage.id, status: passage.status, updatedAt: passage.updatedAt.toISOString(), title: passage.title, subject: passage.subject, image: passage.image,
    content: learningContentSchema.parse(passage.content), provenance: toProvenanceState(passage), importedFrom: toImportedFrom(passage),
  };
}
