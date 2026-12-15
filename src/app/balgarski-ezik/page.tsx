import Link from "next/link";
import { connection } from "next/server";

import { ArrowRight } from "lucide-react";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { heroLinkClass } from "@/components/page-hero";
import { EmptyState } from "@/components/empty-state";
import { TopicTree } from "@/features/language/components/topic-tree";
import { getLanguageCatalog } from "@/features/language/server/published-lessons";
import { countFact } from "@/features/learning/catalog-text";
import { CatalogIntro } from "@/features/learning/components/catalog-intro";
import { learningPageMetadata } from "@/features/learning/server/page-metadata";

export function generateMetadata() {
  return learningPageMetadata("Български език", "Правила, обяснения и примери по теми за подготовка за ДЗИ по БЕЛ.", "/balgarski-ezik");
}

export default async function LanguagePage() {
  await connection();
  const { topics, lessons } = await getLanguageCatalog();
  const rootTopics = topics.filter((topic) => topic.parentId === null);
  return <div className="space-y-12 md:space-y-16">
    <CatalogIntro
      breadcrumbs={<Breadcrumbs items={[{ label: "Учи", href: "/uchi" }, { label: "Български език" }]} />}
      title="Български език"
      eyebrow="Учи · правила с примери"
      lede="Избери тема и преговори правилата с обяснения и примери."
      illustration="pencil"
      facts={lessons.length > 0 ? [countFact(rootTopics.length, "тема", "теми"), countFact(lessons.length, "урок", "урока")] : []}
      actions={<Link href="/testove" className={heroLinkClass}>Тестове по теми <ArrowRight aria-hidden="true" className="size-4" /></Link>}
    />
    {topics.length === 0
      ? <EmptyState illustration="pencil"
        actions={<Link href="/uchi" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Към учебните материали</Link>}>
        Все още няма публикувани теми. Подготвяме проверени уроци.
      </EmptyState>
      : <TopicTree topics={topics} lessons={lessons} />}
  </div>;
}
