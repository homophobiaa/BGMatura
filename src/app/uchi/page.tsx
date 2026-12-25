import { connection } from "next/server";

import { getLanguageCatalog } from "@/features/language/server/published-lessons";
import { LearningHub } from "@/features/learning/components/LearningHub";
import { learningPageMetadata } from "@/features/learning/server/page-metadata";
import { noCatalogFilters } from "@/features/literature/catalog-filters";
import { getLiteratureCatalog } from "@/features/literature/server/catalog";

/** How many published entries each area shows as a place to start. */
const startingPoints = 4;

export function generateMetadata() {
  return learningPageMetadata("Учи", "Литература и български език за подготовка за ДЗИ по БЕЛ: автори, произведения и уроци.", "/uchi");
}

export default async function LearningHubPage() {
  await connection();
  const [{ works }, { lessons }] = await Promise.all([
    getLiteratureCatalog(noCatalogFilters),
    getLanguageCatalog(),
  ]);
  return <LearningHub
    works={works.slice(0, startingPoints).map(({ slug, title, author, scene }) => ({ slug, title, author: author?.name ?? null, scene }))}
    lessons={lessons.slice(0, startingPoints).map(({ slug, title }) => ({ slug, title }))} />;
}
