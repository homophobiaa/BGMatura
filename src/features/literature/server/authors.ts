import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { getDatabase } from "@/server/database";
import type { TimelineWork } from "@/features/literature/timeline";
import { sceneForAuthor, sceneForWork, type SceneName } from "@/features/scenes/scene-names";

type AuthorDatabase = Pick<Prisma.TransactionClient, "author">;

// The database collation does not order Bulgarian names reliably; sort for readers in Node.
const bulgarianOrder = new Intl.Collator("bg", { ignorePunctuation: true });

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
  publishedWorkCount: number;
  /** The picture of one of their published works: no photograph is needed, and none is invented. */
  scene: SceneName;
};

/**
 * Every published author for the public index at /avtori, with the number of their published
 * works. Draft works are never counted.
 */
export async function listPublishedAuthors(database: AuthorDatabase = getDatabase()): Promise<PublishedAuthorPreview[]> {
  const authors = await database.author.findMany({
    where: { status: "PUBLISHED" },
    select: {
      name: true, slug: true,
      works: { where: { status: "PUBLISHED" }, select: { slug: true, topic: { select: { slug: true, status: true } } }, orderBy: [{ title: "asc" }, { id: "asc" }] },
    },
    orderBy: [{ name: "asc" }, { id: "asc" }],
  });
  authors.sort((left, right) => bulgarianOrder.compare(left.name, right.name));
  return authors.map(({ name, slug, works }) => ({
    name,
    slug,
    publishedWorkCount: works.length,
    scene: sceneForAuthor(slug, works.map((work) => ({ slug: work.slug, scene: sceneForWork(work.slug, work.topic?.status === "PUBLISHED" ? work.topic.slug : null) }))),
  }));
}

export type AuthorWorkConnections = {
  name: string;
  slug: string;
  works: { title: string; slug: string; scene: SceneName }[];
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
      works: { where: { status: "PUBLISHED" }, select: { title: true, slug: true, topic: { select: { slug: true, status: true } } }, orderBy: [{ title: "asc" }, { id: "asc" }] },
    },
  });
  return authors.toSorted((left, right) => bulgarianOrder.compare(left.name, right.name)).map((author) => ({
    ...author,
    works: author.works.toSorted((left, right) => bulgarianOrder.compare(left.title, right.title))
      .map(({ topic, ...work }) => ({ ...work, scene: sceneForWork(work.slug, topic?.status === "PUBLISHED" ? topic.slug : null) })),
  }));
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
      title: true, slug: true, year: true, genre: true, topic: { select: { slug: true, status: true } },
      author: { select: { name: true, slug: true, status: true, birthYear: true, deathYear: true } },
    },
  });
  const placed: TimelineWork[] = [];
  for (const { author, topic, year, ...work } of works) {
    if (year === null) continue;
    placed.push({ ...work, year, scene: sceneForWork(work.slug, topic?.status === "PUBLISHED" ? topic.slug : null), author: author.status === "PUBLISHED"
      ? { name: author.name, slug: author.slug, birthYear: author.birthYear, deathYear: author.deathYear } : null });
  }
  return { works: placed, withoutYear: works.length - placed.length };
}
