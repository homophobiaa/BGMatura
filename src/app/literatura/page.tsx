import Link from "next/link";
import { connection } from "next/server";

import { ArrowRight } from "lucide-react";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { heroLinkClass } from "@/components/page-hero";
import { EmptyState } from "@/components/empty-state";
import { countFact, countPhrase, textExcerpt } from "@/features/learning/catalog-text";
import { CatalogIntro } from "@/features/learning/components/catalog-intro";
import { LearningCard } from "@/features/learning/components/learning-card";
import { learningPageMetadata } from "@/features/learning/server/page-metadata";
import { readCatalogFilters } from "@/features/literature/catalog-filters";
import { LiteratureFilters } from "@/features/literature/components/catalog-filters";
import { getLiteratureCatalog } from "@/features/literature/server/catalog";

/** Card previews stay short; the full summary is on the work page. */
const summaryPreviewLength = 240;

export function generateMetadata() {
  return learningPageMetadata("Литература", "Автори, произведения, теми и насоки за подготовка за ДЗИ по БЕЛ.", "/literatura");
}

export default async function LiteraturePage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const filters = readCatalogFilters(await searchParams);
  const { works, authors, genres, topics } = await getLiteratureCatalog(filters);
  const filtered = Boolean(filters.query || filters.author || filters.genre || filters.topic);
  const topic = topics.find(({ slug }) => slug === filters.topic);
  return <div className="space-y-12 md:space-y-16">
    <CatalogIntro
      breadcrumbs={<Breadcrumbs items={[{ label: "Учи", href: "/uchi" }, { label: "Литература" }]} />}
      title="Литература"
      eyebrow="Учи · автори и произведения"
      lede="Намери произведение и разгледай автора, темите и насоките за прочит."
      illustration="book"
      facts={[
        ...(authors.length > 0 ? [countFact(authors.length, "автор", "автори")] : []),
        ...(genres.length > 0 ? [countFact(genres.length, "жанр", "жанра")] : []),
      ]}
      actions={<Link href="/avtori" prefetch={true} className={heroLinkClass}>Всички автори <ArrowRight aria-hidden="true" className="size-4" /></Link>}
    />

    <section aria-labelledby="literature-results" className="space-y-6">
      <h2 id="literature-results" className={topic ? "section-heading" : "sr-only"}>{topic ? `Произведения по темата „${topic.title}“` : "Произведения"}</h2>
      <LiteratureFilters filters={filters} authors={authors} genres={genres} topics={topics} />
      {works.length > 0 && <p className="text-caption text-muted">
        {filtered ? `Намерени: ${countPhrase(works.length, "произведение", "произведения")}` : countPhrase(works.length, "произведение", "произведения")}
      </p>}
      {works.length === 0
        ? <EmptyState illustration="book"
          actions={filtered ? undefined : <Link href="/balgarski-ezik" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Към българския език</Link>}>
          {filtered ? "Няма намерени резултати. Промени търсенето или изчисти филтрите." : "Все още няма публикувани произведения. Подготвяме проверени учебни материали."}
        </EmptyState>
        : <ul aria-label="Произведения" className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {works.map((work) => <li key={work.slug} className="learning-scroll-reveal min-w-0">
            <LearningCard kind="work" slug={work.slug} href={`/literatura/${encodeURIComponent(work.slug)}`} title={work.title}
              eyebrow={work.genre ? <span className="inline-flex rounded-pill bg-canvas px-3 py-1 text-label text-ink">{work.genre}</span> : undefined}
              actionLabel="Към произведението">
              {work.author && <p><Link href={`/avtori/${encodeURIComponent(work.author.slug)}`} prefetch={true} className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">{work.author.name}</Link></p>}
              {work.summary && <p className="line-clamp-3 [overflow-wrap:anywhere]">{textExcerpt(work.summary, summaryPreviewLength)}</p>}
            </LearningCard>
          </li>)}
        </ul>}
    </section>
  </div>;
}
