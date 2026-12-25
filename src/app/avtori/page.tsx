import Link from "next/link";
import { connection } from "next/server";

import { BackToTop } from "@/components/back-to-top";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { countPhrase } from "@/features/learning/catalog-text";
import { catalogHeadingId } from "@/features/learning/components/catalog-intro";
import { SceneCard, smallSceneGridClass } from "@/features/learning/components/learning-card";
import { SceneHead } from "@/features/learning/components/scene-head";
import { learningPageMetadata } from "@/features/learning/server/page-metadata";
import { AuthorWorkMap } from "@/features/literature/components/author-work-map";
import { LiteratureTimeline } from "@/features/literature/components/literature-timeline";
import { LiteratureViews, type LiteratureView } from "@/features/literature/components/literature-views";
import { listAuthorWorkConnections, listPublishedAuthors, listTimelineWorks } from "@/features/literature/server/authors";
import type { SceneName } from "@/features/scenes/scene-names";

export function generateMetadata() {
  return learningPageMetadata("Автори", "Българските автори от учебната програма: контекст и произведения за подготовка за ДЗИ по БЕЛ.", "/avtori");
}

/** Three views of the same published authors: pictures (default), the author–work map and the timeline. */
type AuthorsView = Exclude<LiteratureView, "works">;

function readView(value: string | string[] | undefined): AuthorsView {
  if (value === "karta") return "map";
  if (value === "hronologiya") return "timeline";
  return "authors";
}

const viewHeads: Record<AuthorsView, { scene: SceneName; lede: string }> = {
  authors: { scene: "theme-trudat-i-tvorchestvoto", lede: "Всеки автор е показан чрез свое произведение." },
  map: { scene: "theme-izborat-i-razdvoenieto", lede: "Кой какво е написал: линиите водят от автора към произведенията му." },
  timeline: { scene: "theme-minaloto-i-pametta", lede: "Произведенията по година на създаване или първо издание." },
};

export default async function AuthorsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection();
  const view = readView((await searchParams).izgled);
  const authors = await listPublishedAuthors();
  const { scene, lede } = viewHeads[view];
  return <div className="study-page space-y-8 md:space-y-10">
    <SceneHead headingId={catalogHeadingId} title="Автори" scene={scene}
      breadcrumbs={<Breadcrumbs items={[{ label: "Учи", href: "/uchi" }, { label: "Литература", href: "/literatura" }, { label: "Автори" }]} />}>
      <p className="mt-2">{lede}</p>
    </SceneHead>
    <BackToTop headingId={catalogHeadingId} />
    <LiteratureViews current={view} />

    {authors.length === 0
      ? <EmptyState illustration="quill"
        actions={<Link href="/uchi" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Към учебните материали</Link>}>
        Все още няма публикувани автори. Подготвяме проверени учебни материали.
      </EmptyState>
      : view === "timeline" ? <section aria-labelledby="timeline-heading">
        <h2 id="timeline-heading" className="sr-only">Хронология на произведенията</h2>
        <LiteratureTimeline {...await listTimelineWorks()} />
      </section>
      : view === "map" ? <section aria-labelledby="author-map-heading">
        <h2 id="author-map-heading" className="sr-only">Автори и произведения</h2>
        <AuthorWorkMap authors={await listAuthorWorkConnections()} />
      </section>
      : <ul aria-label="Автори по азбучен ред" className={`${smallSceneGridClass} md:grid-cols-4 lg:grid-cols-6`}>
        {authors.map((author) => <li key={author.slug} className="min-w-0">
          <SceneCard small kind="author" slug={author.slug} href={`/avtori/${encodeURIComponent(author.slug)}`} title={author.name} scene={author.scene}
            detail={author.publishedWorkCount > 0 ? countPhrase(author.publishedWorkCount, "произведение", "произведения") : undefined} />
        </li>)}
      </ul>}
  </div>;
}
