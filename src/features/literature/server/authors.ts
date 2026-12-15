import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { getDatabase } from "@/server/database";
import { textExcerpt } from "@/features/learning/catalog-text";

type AuthorDatabase = Pick<Prisma.TransactionClient, "author">;

// The database collation does not order Bulgarian names reliably; sort for readers in Node.
const bulgarianOrder = new Intl.Collator("bg", { ignorePunctuation: true });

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
  authors.sort((left, right) => bulgarianOrder.compare(left.name, right.name));
  return authors.map(({ name, slug, context, _count }) => ({
    name,
    slug,
    contextPreview: textExcerpt(context, authorContextPreviewLength),
    publishedWorkCount: _count.works,
  }));
}

export type AuthorWorkConnections = {
  name: string;
  slug: string;
  works: { title: string; slug: string; genre: string | null }[];
};

/**
 * Published authors with their published works, for the author–work map on /avtori (#185).
 * Only published records on both ends: a draft work never appears as a connection.
 */
export async function listAuthorWorkConnections(database: AuthorDatabase = getDatabase()): Promise<AuthorWorkConnections[]> {
  const authors = await database.author.findMany({
    where: { status: "PUBLISHED" },
    select: {
      name: true, slug: true,
      works: { where: { status: "PUBLISHED" }, select: { title: true, slug: true, genre: true }, orderBy: [{ title: "asc" }, { id: "asc" }] },
    },
  });
  for (const author of authors) author.works.sort((left, right) => bulgarianOrder.compare(left.title, right.title));
  return authors.sort((left, right) => bulgarianOrder.compare(left.name, right.name));
}
