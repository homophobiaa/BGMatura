import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import type { CatalogFilters } from "@/features/literature/catalog-filters";
import { sceneForWork } from "@/features/scenes/scene-names";
import { schoolYearOf } from "@/features/topics/school-year";
import { publishedTopicIds } from "@/features/topics/server/visibility";
import { getDatabase } from "@/server/database";

type CatalogDatabase = Pick<Prisma.TransactionClient, "work" | "author" | "topic">;

const workPreview = {
  title: true, slug: true, genre: true, summary: true,
  author: { select: { name: true, slug: true, status: true } },
  topicId: true,
} satisfies Prisma.WorkSelect;

export async function getLiteratureCatalog(filters: CatalogFilters, database: CatalogDatabase = getDatabase()) {
  const publicWhere = { status: "PUBLISHED" } satisfies Prisma.WorkWhereInput;
  // Themes in programme order, each with at least one public work.
  const topics = await database.topic.findMany({
    where: { id: { in: [...await publishedTopicIds(database)] }, subject: "LITERATURE", works: { some: publicWhere } },
    select: { id: true, title: true, slug: true }, orderBy: [{ position: "asc" }, { title: "asc" }, { id: "asc" }],
  });
  const chosenTopics = topics.filter(({ slug }) =>
    (!filters.topic || slug === filters.topic) && (!filters.schoolYear || schoolYearOf(slug) === filters.schoolYear));
  const byTopic = Boolean(filters.topic || filters.schoolYear);
  // An unknown or hidden theme finds nothing, as an unknown author does.
  const works = byTopic && chosenTopics.length === 0 ? [] : await database.work.findMany({
    where: {
      ...publicWhere,
      ...(filters.author ? { author: { status: "PUBLISHED", slug: filters.author } } : {}),
      ...(filters.genre ? { genre: filters.genre } : {}),
      ...(byTopic ? { topicId: { in: chosenTopics.map(({ id }) => id) } } : {}),
    },
    select: workPreview,
    orderBy: [{ title: "asc" }, { id: "asc" }],
  });
  // Facets come from public records only, independent of the current selection.
  const authors = await database.author.findMany({
      where: { status: "PUBLISHED", works: { some: publicWhere } },
      select: { name: true, slug: true }, orderBy: [{ name: "asc" }, { id: "asc" }],
    });
  const genres = await database.work.findMany({ where: publicWhere, select: { genre: true }, distinct: ["genre"], orderBy: { genre: "asc" } });
  // The portable local cluster uses C collation, whose ILIKE does not fold Cyrillic.
  // Fold the small public MVP catalog explicitly so search works across hosts.
  const searchText = filters.query.normalize("NFC").toLocaleLowerCase("bg");
  const publicWorks = works.map(({ author, topicId, ...work }) => {
    const topicSlug = topics.find(({ id }) => id === topicId)?.slug ?? null;
    return {
      ...work,
      topicSlug,
      scene: sceneForWork(work.slug, topicSlug),
      author: author?.status === "PUBLISHED" ? { name: author.name, slug: author.slug } : null,
    };
  });
  return {
    works: publicWorks.filter((work) => [work.title, work.author?.name ?? ""].some((value) => value.normalize("NFC").toLocaleLowerCase("bg").includes(searchText))),
    authors,
    topics: topics.map(({ title, slug }) => ({ title, slug })),
    genres: genres.flatMap(({ genre }) => genre?.trim() ? [genre] : []),
  };
}

export async function listPublishedAuthorWorks(authorSlug: string, database: CatalogDatabase = getDatabase()) {
  const works = await database.work.findMany({
    where: { status: "PUBLISHED", author: { slug: authorSlug, status: "PUBLISHED" } },
    select: { id: true, title: true, slug: true, genre: true, year: true, topic: { select: { slug: true, status: true } } },
    orderBy: [{ title: "asc" }, { id: "asc" }],
  });
  return works.map(({ topic, ...work }) => ({ ...work, scene: sceneForWork(work.slug, topic?.status === "PUBLISHED" ? topic.slug : null) }));
}

/** How many related works a work's page offers: one row of cards on a wide screen. */
const relatedWorkCount = 4;

/** Other public works to go on with: the same author's first, then the same theme's. */
export async function listRelatedWorks(work: { id: string; author: { slug: string } | null; topic: { slug: string } | null }, database: CatalogDatabase = getDatabase()) {
  const authorSlug = work.author?.slug;
  const topicSlug = work.topic?.slug;
  if (!authorSlug && !topicSlug) return [];
  const works = await database.work.findMany({
    where: {
      status: "PUBLISHED", id: { not: work.id },
      OR: [
        ...(authorSlug ? [{ author: { slug: authorSlug, status: "PUBLISHED" as const } }] : []),
        ...(topicSlug ? [{ topic: { slug: topicSlug, status: "PUBLISHED" as const } }] : []),
      ],
    },
    select: { title: true, slug: true, author: { select: { name: true, slug: true, status: true } }, topic: { select: { slug: true, status: true } } },
    orderBy: [{ title: "asc" }, { id: "asc" }],
  });
  const bySameAuthor = (candidate: (typeof works)[number]) => candidate.author?.slug === authorSlug ? 0 : 1;
  return works.toSorted((first, second) => bySameAuthor(first) - bySameAuthor(second)).slice(0, relatedWorkCount).map(({ topic, author, ...related }) => ({
    ...related,
    scene: sceneForWork(related.slug, topic?.status === "PUBLISHED" ? topic.slug : null),
    author: author?.status === "PUBLISHED" ? author.name : null,
  }));
}

/** Works for the home page, best first: different pictures, times and moods. */
const homeWorkSlugs = ["zhelezniyat-svetilnik", "andreshko", "spi-ezeroto", "gradushka", "pod-igoto", "hadzhi-dimitar", "bay-ganyo", "po-zhitsata"] as const;
const homeWorkCount = 4;

/** Those of them that are public, filled up with other public works. */
export async function listHomeWorks(database: CatalogDatabase = getDatabase()) {
  const select = { title: true, slug: true, author: { select: { name: true, status: true } }, topic: { select: { slug: true, status: true } } } satisfies Prisma.WorkSelect;
  const [chosen, others] = await Promise.all([
    database.work.findMany({ where: { status: "PUBLISHED", slug: { in: [...homeWorkSlugs] } }, select }),
    database.work.findMany({ where: { status: "PUBLISHED", slug: { notIn: [...homeWorkSlugs] } }, select, orderBy: [{ title: "asc" }, { id: "asc" }], take: homeWorkCount }),
  ]);
  const inOrder = homeWorkSlugs.flatMap((slug) => chosen.find((work) => work.slug === slug) ?? []);
  return [...inOrder, ...others].slice(0, homeWorkCount).map(({ topic, author, ...work }) => ({
    ...work,
    scene: sceneForWork(work.slug, topic?.status === "PUBLISHED" ? topic.slug : null),
    author: author?.status === "PUBLISHED" ? author.name : null,
  }));
}
