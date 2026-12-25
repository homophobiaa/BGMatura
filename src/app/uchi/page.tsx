import { connection } from "next/server";

import { getLanguageCatalog } from "@/features/language/server/published-lessons";
import { LearningHub, type HubEntry } from "@/features/learning/components/LearningHub";
import { learningPageMetadata } from "@/features/learning/server/page-metadata";
import { noCatalogFilters } from "@/features/literature/catalog-filters";
import { getLiteratureCatalog } from "@/features/literature/server/catalog";

/** How many published entries each area offers as a place to start. */
const STARTING_POINTS = 4;

export function generateMetadata() {
  return learningPageMetadata("Учи", "Литература и български език за подготовка за ДЗИ по БЕЛ: автори, произведения и уроци.", "/uchi");
}

export default async function LearningHubPage() {
  await connection();
  const [{ works }, { lessons }] = await Promise.all([
    getLiteratureCatalog(noCatalogFilters),
    getLanguageCatalog(),
  ]);
  const workEntries: HubEntry[] = works.slice(0, STARTING_POINTS).map((work) => ({
    href: `/literatura/${encodeURIComponent(work.slug)}`,
    title: work.title,
    detail: work.author?.name ?? null,
  }));
  const lessonEntries: HubEntry[] = lessons.slice(0, STARTING_POINTS).map((lesson) => ({
    href: `/balgarski-ezik/${encodeURIComponent(lesson.slug)}`,
    title: lesson.title,
    detail: null,
  }));
  return <LearningHub works={workEntries} lessons={lessonEntries} totals={{ works: works.length, lessons: lessons.length }} />;
}
