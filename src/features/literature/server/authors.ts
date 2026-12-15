import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { getDatabase } from "@/server/database";
import { textExcerpt } from "@/features/learning/catalog-text";

type AuthorDatabase = Pick<Prisma.TransactionClient, "author">;

/** Longest author context preview on the index. The full text is on the author page. */
const authorContextPreviewLength = 220;

/** A draft never resolves through the public reading boundary. No admin writes are exposed here. */
export function findPublishedAuthorBySlug(slug: string, database: AuthorDatabase = getDatabase()) {
  return database.author.findFirst({
    where: { slug, status: "PUBLISHED" },
    select: { id: true, name: true, slug: true, context: true },
  });
}

export type PublishedAuthorPreview = {
  name: string;
  slug: string;
  contextPreview: string | null;
  publishedWorkCount: number;
};

/**
 * Every published author for the public index at /avtori, with the number of their published
 * works. Draft works are never counted, and only a short context preview leaves the server.
 */
export async function listPublishedAuthors(database: AuthorDatabase = getDatabase()): Promise<PublishedAuthorPreview[]> {
  const authors = await database.author.findMany({
    where: { status: "PUBLISHED" },
    select: {
      name: true, slug: true, context: true,
      _count: { select: { works: { where: { status: "PUBLISHED" } } } },
    },
    orderBy: [{ name: "asc" }, { id: "asc" }],
  });
  // The database collation does not order Bulgarian names reliably; sort for readers in Node.
  const collator = new Intl.Collator("bg", { ignorePunctuation: true });
  authors.sort((left, right) => collator.compare(left.name, right.name));
  return authors.map(({ name, slug, context, _count }) => ({
    name,
    slug,
    contextPreview: textExcerpt(context, authorContextPreviewLength),
    publishedWorkCount: _count.works,
  }));
}
