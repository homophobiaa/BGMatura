import Link from "next/link";
import { connection } from "next/server";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { TopicSheets } from "@/features/language/components/topic-sheets";
import { getLanguageCatalog } from "@/features/language/server/published-lessons";
import { countPhrase } from "@/features/learning/catalog-text";
import { SceneHead } from "@/features/learning/components/scene-head";
import { learningPageMetadata } from "@/features/learning/server/page-metadata";

export function generateMetadata() {
  return learningPageMetadata("Български език", "Правила, обяснения и примери по теми за подготовка за ДЗИ по БЕЛ.", "/balgarski-ezik");
}

export default async function LanguagePage() {
  await connection();
  const { topics, lessons } = await getLanguageCatalog();
  return <div className="study-page space-y-10 md:space-y-14">
    <SceneHead scene="wide-language" title="Български език" breadcrumbs={<Breadcrumbs items={[{ label: "Учи", href: "/uchi" }, { label: "Български език" }]} />}>
      <p className="mt-3">{lessons.length > 0 ? `${countPhrase(lessons.length, "урок", "урока")} с правила, сравнения и кратки упражнения.` : "Правилата с обяснения и примери."}</p>
      <p><Link href="/testove" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Направо към въпросите</Link></p>
    </SceneHead>
    {topics.length === 0
      ? <EmptyState illustration="pencil"
        actions={<Link href="/uchi" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Към учебните материали</Link>}>
        Все още няма публикувани теми. Подготвяме проверени уроци.
      </EmptyState>
      : <TopicSheets topics={topics} lessons={lessons} />}
  </div>;
}
