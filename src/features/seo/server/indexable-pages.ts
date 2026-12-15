import "server-only";

import { getLanguageCatalog } from "@/features/language/server/published-lessons";
import { listPublishedAuthors } from "@/features/literature/server/authors";
import { listPublicExams } from "@/features/exams/server/catalog";
import type { Prisma } from "@/generated/prisma/client";
import { getDatabase } from "@/server/database";

/**
 * Public pages meant for search engines. Private routes (admin, previews, attempts, results, history,
 * profile, sign-in) are never listed here; they also send `noindex`, and their own access checks are
 * what keeps them private.
 */
export const staticIndexablePaths = [
  "/", "/uchi", "/za-proekta", "/literatura", "/avtori", "/balgarski-ezik", "/testove", "/matura", "/poveritelnost",
] as const;

type SitemapDatabase = Pick<Prisma.TransactionClient, "author" | "work" | "topic" | "lesson" | "exam">;

/**
 * Every indexable path, read through the same public boundaries the pages use, so a draft or an
 * unpublished ancestor never appears.
 */
export async function listIndexablePaths(database: SitemapDatabase = getDatabase()): Promise<string[]> {
  const authors = await listPublishedAuthors(database);
  // Matches findPublishedWorkBySlug: a published work is public even while its author is a draft.
  const works = await database.work.findMany({ where: { status: "PUBLISHED" }, select: { slug: true }, orderBy: { slug: "asc" } });
  const { lessons } = await getLanguageCatalog(database);
  const exams: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await listPublicExams(cursor, database);
    exams.push(...page.exams.map(({ id }) => id));
    cursor = page.next ?? undefined;
  } while (cursor);

  return [
    ...staticIndexablePaths,
    ...authors.map(({ slug }) => `/avtori/${encodeURIComponent(slug)}`),
    ...works.map(({ slug }) => `/literatura/${encodeURIComponent(slug)}`),
    ...lessons.map(({ slug }) => `/balgarski-ezik/${encodeURIComponent(slug)}`),
    ...exams.map((id) => `/matura/${id}`),
  ];
}
