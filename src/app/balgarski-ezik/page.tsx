import Link from "next/link";
import { connection } from "next/server";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { Feedback } from "@/components/ui/feedback";
import { TopicTree } from "@/features/language/components/topic-tree";
import { getLanguageCatalog } from "@/features/language/server/published-lessons";
import { countPhrase } from "@/features/learning/catalog-text";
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
      lede="Избери тема и преговори правилата с обяснения и примери."
      aside={lessons.length > 0 ? <>
        <p className="text-caption text-muted">{countPhrase(rootTopics.length, "тема", "теми")} · {countPhrase(lessons.length, "урок", "урока")}</p>
        <Link href="/testove" className="inline-flex min-h-11 items-center text-label text-primary underline underline-offset-4">Тестове по теми</Link>
      </> : undefined}
    />
    {topics.length === 0
      ? <div className="max-w-reading space-y-4">
        <Feedback>Все още няма публикувани теми. Подготвяме проверени уроци.</Feedback>
        <Link href="/uchi" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Към учебните материали</Link>
      </div>
      : <TopicTree topics={topics} lessons={lessons} />}
  </div>;
}
