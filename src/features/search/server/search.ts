import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import { getDatabase } from "@/server/database";
import { searchDocuments, type SearchDocument, type SearchHit } from "../matching";

/** Published records only. A work's author is named only when the author is published too, as on the work page. */
async function readSearchDocuments(database: PrismaClient): Promise<SearchDocument[]> {
  const [authors, works, lessons] = await Promise.all([
    database.author.findMany({ where: { status: "PUBLISHED" }, select: { name: true, slug: true, context: true } }),
    database.work.findMany({
      where: { status: "PUBLISHED" },
      select: {
        title: true, slug: true, genre: true, summary: true, themes: true, characters: true,
        author: { select: { name: true, status: true } },
      },
    }),
    database.lesson.findMany({
      where: { status: "PUBLISHED", topic: { status: "PUBLISHED" } },
      select: { title: true, slug: true, topic: { select: { title: true } } },
    }),
  ]);

  return [
    ...authors.map(({ name, slug, context }): SearchDocument => ({
      kind: "author", href: `/avtori/${slug}`, title: name, subtitle: null, fields: context ? [context] : [],
    })),
    ...works.map(({ title, slug, genre, summary, themes, characters, author }): SearchDocument => {
      const authorName = author.status === "PUBLISHED" ? author.name : null;
      return {
        kind: "work", href: `/literatura/${slug}`, title,
        subtitle: [authorName, genre].filter(Boolean).join(" · ") || null,
        fields: [summary ?? "", ...themes, ...characters].filter(Boolean),
      };
    }),
    ...lessons.map(({ title, slug, topic }): SearchDocument => ({
      kind: "lesson", href: `/balgarski-ezik/${slug}`, title, subtitle: topic.title, fields: [],
    })),
  ];
}

export async function searchPublishedContent(query: string, database: PrismaClient = getDatabase()): Promise<SearchHit[]> {
  return searchDocuments(await readSearchDocuments(database), query);
}
