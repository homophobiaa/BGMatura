import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { getDatabase } from "@/server/database";
import { textExcerpt } from "@/features/learning/catalog-text";
import type { TimelineWork } from "@/features/literature/timeline";
import { sceneForAuthor, sceneForWork, type SceneName } from "@/features/scenes/scene-names";

type AuthorDatabase = Pick<Prisma.TransactionClient, "author">;

// The database collation does not order Bulgarian names reliably; sort for readers in Node.
const bulgarianOrder = new Intl.Collator("bg", { ignorePunctuation: true });

/** Longest author context preview on the index. The full text is on the author page. */
const authorContextPreviewLength = 220;

/** A draft never resolves through the public reading boundary. No admin writes are exposed here. */
export function findPublishedAuthorBySlug(slug: string, database: AuthorDatabase = getDatabase()) {
  return database.author.findFirst({
    where: { slug, status: "PUBLISHED" },
    select: { id: true, name: true, slug: true, context: true, birthYear: true, deathYear: true },
  });
}

export type PublishedAuthorPreview = {
  name: string;
  slug: string;
  contextPreview: string | null;
  publishedWorkCount: number;
  /** The picture of one of their published works: no photograph is needed, and none is invented. */
  scene: SceneName;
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
      works: { where: { status: "PUBLISHED" }, select: { slug: true, topic: { select: { slug: true, status: true } } }, orderBy: [{ title: "asc" }, { id: "asc" }] },
    },
    orderBy: [{ name: "asc" }, { id: "asc" }],
  });
  authors.sort((left, right) => bulgarianOrder.compare(left.name, right.name));
  return authors.map(({ name, slug, context, works }) => ({
    name,
    slug,
    contextPreview: textExcerpt(context, authorContextPreviewLength),
    publishedWorkCount: works.length,
    scene: sceneForAuthor(slug, works.map((work) => ({ slug: work.slug, scene: sceneForWork(work.slug, work.topic?.status === "PUBLISHED" ? work.topic.slug : null) }))),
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

/**
 * Published works with a reviewed year, for the timeline on /avtori (#185), plus how many published
 * works still have none. Matches the public work boundary: a published work is public even while its
 * author is a draft, but then the author is not named or linked.
 */
export async function listTimelineWorks(database: Pick<Prisma.TransactionClient, "work"> = getDatabase()) {
  const works = await database.work.findMany({
    where: { status: "PUBLISHED" },
    select: {
      title: true, slug: true, year: true, genre: true,
      author: { select: { name: true, slug: true, status: true, birthYear: true, deathYear: true } },
    },
  });
  const placed: TimelineWork[] = [];
  for (const { author, year, ...work } of works) {
    if (year === null) continue;
    placed.push({ ...work, year, author: author.status === "PUBLISHED"
      ? { name: author.name, slug: author.slug, birthYear: author.birthYear, deathYear: author.deathYear } : null });
  }
  return { works: placed, withoutYear: works.length - placed.length };
}
