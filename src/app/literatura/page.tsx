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
import { catalogAddress, noCatalogFilters, readCatalogFilters } from "@/features/literature/catalog-filters";
import { LiteratureFilters } from "@/features/literature/components/catalog-filters";
import { LiteratureViews } from "@/features/literature/components/literature-views";
import { getLiteratureCatalog } from "@/features/literature/server/catalog";
import { sceneForTheme, type SceneName } from "@/features/scenes/scene-names";
import { schoolYearOf } from "@/features/topics/school-year";

type CatalogWork = Awaited<ReturnType<typeof getLiteratureCatalog>>["works"][number];

/** The landscape above the whole catalogue, and above one school year. A chosen theme brings its own. */
const catalogueScenes = { all: "theme-prirodata", 11: "theme-rodnoto-i-chuzhdoto", 12: "theme-vyarata-i-nadezhdata" } satisfies Record<string, SceneName>;

export function generateMetadata() {
  return learningPageMetadata("Литература", "Автори, произведения, теми и насоки за подготовка за ДЗИ по БЕЛ.", "/literatura");
}

function WorkCards({ works, titleLevel, label, className = `${smallSceneGridClass} md:grid-cols-4 lg:grid-cols-6` }: { works: readonly CatalogWork[]; titleLevel: "h3" | "h4"; label: string; className?: string }) {
  return <ul aria-label={label} className={className}>
    {works.map((work) => <li key={work.slug} className="min-w-0">
      <SceneCard small kind="work" slug={work.slug} href={`/literatura/${encodeURIComponent(work.slug)}`} title={work.title} titleLevel={titleLevel} scene={work.scene} detail={work.author?.name} />
    </li>)}
  </ul>;
}

export default async function LiteraturePage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const filters = readCatalogFilters(await searchParams);
  const { works, authors, genres, topics } = await getLiteratureCatalog(filters);
  const filtered = catalogAddress(filters) !== "/literatura";
  const topic = topics.find(({ slug }) => slug === filters.topic);
  // The programme's own order, unless the student looks for something: then the works found stand in one list.
  const byTheme = !filters.query && !filters.author && !filters.genre;
  const themes = topics.map((theme) => ({ ...theme, works: works.filter(({ topicSlug }) => topicSlug === theme.slug) })).filter((theme) => theme.works.length > 0);
  const groups = [
    { title: "11. клас", themes: themes.filter(({ slug }) => schoolYearOf(slug) === 11) },
    { title: "12. клас", themes: themes.filter(({ slug }) => schoolYearOf(slug) === 12) },
    { title: "Други теми", themes: themes.filter(({ slug }) => schoolYearOf(slug) === null) },
  ].filter((group) => group.themes.length > 0);
  const withoutTheme = works.filter(({ topicSlug }) => topicSlug === null);

  return <div className="study-page space-y-8 md:space-y-10">
    <SceneHead headingId={catalogHeadingId} title="Литература" scene={topic ? sceneForTheme(topic.slug) : catalogueScenes[filters.schoolYear ?? "all"]}
      breadcrumbs={<Breadcrumbs items={[{ label: "Учи", href: "/uchi" }, { label: "Литература" }]} />}>
      <p className="mt-2">{topic ? <>Тема: {topic.title}</> : "Произведенията за матурата, подредени по теми."}</p>
    </SceneHead>
    <BackToTop headingId={catalogHeadingId} />
    <LiteratureViews current="works" />
    <LiteratureFilters filters={filters} authors={authors} genres={genres} topics={topics} />

    <section aria-labelledby="literature-results" className="catalog-results space-y-10 md:space-y-14">
      <h2 id="literature-results" className="sr-only">Произведения</h2>
      {works.length === 0
        ? <EmptyState illustration="book"
          actions={filtered ? undefined : <Link href="/balgarski-ezik" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Към българския език</Link>}>
          {filtered ? "Няма намерени резултати. Промени търсенето или изчисти филтрите." : "Все още няма публикувани произведения. Подготвяме проверени учебни материали."}
        </EmptyState>
        : <p role="status" className={filtered ? "text-muted" : "sr-only"}>{countPhrase(works.length, "произведение", "произведения")}</p>}
      {byTheme ? <>
        {groups.map((group) => <section key={group.title} aria-label={group.title} className="space-y-6">
          <h3 className="catalog-school-year">{group.title}</h3>
          <div className="catalog-themes">
            {group.themes.map((theme) => <div key={theme.slug} className="catalog-theme" data-works={Math.min(theme.works.length, 3)}>
              <h4>
                {topic ? theme.title : <Link href={catalogAddress({ ...noCatalogFilters, topic: theme.slug })} className="inline-flex min-h-11 items-end decoration-2 underline-offset-4 hover:underline">{theme.title}</Link>}
              </h4>
              <WorkCards works={theme.works} titleLevel="h4" label={theme.title} className="catalog-theme-works" />
            </div>)}
          </div>
        </section>)}
        {withoutTheme.length > 0 && <div className="space-y-6">
          <h3 className="catalog-school-year">Други произведения</h3>
          <WorkCards works={withoutTheme} titleLevel="h4" label="Други произведения" />
        </div>}
      </> : works.length > 0 && <WorkCards works={works} titleLevel="h3" label="Произведения" />}
    </section>
  </div>;
}
