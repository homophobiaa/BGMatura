import Link from "next/link";
import { connection } from "next/server";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { Feedback } from "@/components/ui/feedback";
import { countPhrase, groupByInitial } from "@/features/learning/catalog-text";
import { CatalogIntro } from "@/features/learning/components/catalog-intro";
import { LearningCard } from "@/features/learning/components/learning-card";
import { learningPageMetadata } from "@/features/learning/server/page-metadata";
import { AuthorWorkMap } from "@/features/literature/components/author-work-map";
import { LiteratureTimeline } from "@/features/literature/components/literature-timeline";
import { listAuthorWorkConnections, listPublishedAuthors, listTimelineWorks } from "@/features/literature/server/authors";

export function generateMetadata() {
  return learningPageMetadata("Автори", "Българските автори от учебната програма: контекст и произведения за подготовка за ДЗИ по БЕЛ.", "/avtori");
}

/** Anchor of a letter group. Letters are percent-encoded so the fragment is a plain ASCII id. */
function letterAnchor(initial: string) {
  return `bukva-${encodeURIComponent(initial).replaceAll("%", "")}`;
}

/** Three views of the same published content: cards (default), the author–work map and the timeline. */
type AuthorsView = "cards" | "map" | "timeline";

function readView(value: string | string[] | undefined): AuthorsView {
  if (value === "karta") return "map";
  if (value === "hronologiya") return "timeline";
  return "cards";
}

function ViewSwitch({ view }: { view: AuthorsView }) {
  const options = [
    { view: "cards", href: "/avtori", label: "По азбучен ред" },
    { view: "map", href: "/avtori?izgled=karta", label: "Карта на произведенията" },
    { view: "timeline", href: "/avtori?izgled=hronologiya", label: "Хронология" },
  ] as const;
  return <nav aria-label="Изглед" className="inline-flex flex-wrap gap-1 rounded-lg bg-surface-soft p-1">
    {options.map((option) => <Link key={option.view} href={option.href} aria-current={option.view === view ? "page" : undefined}
      className={`inline-flex min-h-11 items-center rounded-md px-4 text-label ${option.view === view ? "bg-canvas text-ink shadow-[inset_0_0_0_1px_var(--border-control)]" : "text-primary underline underline-offset-4 hover:bg-surface-card"}`}>
      {option.label}
    </Link>)}
  </nav>;
}

export default async function AuthorsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection();
  const view = readView((await searchParams).izgled);
  const authors = await listPublishedAuthors();
  const groups = groupByInitial(authors, (author) => author.name);
  const workCount = authors.reduce((sum, author) => sum + author.publishedWorkCount, 0);
  return <div className="space-y-12 md:space-y-16">
    <CatalogIntro
      breadcrumbs={<Breadcrumbs items={[{ label: "Учи", href: "/uchi" }, { label: "Литература", href: "/literatura" }, { label: "Автори" }]} />}
      title="Автори"
      lede="Разгледай авторите от програмата: кратък контекст за всеки от тях и произведенията му за преговор."
      aside={authors.length > 0 ? <>
        <p className="text-caption text-muted">{countPhrase(authors.length, "автор", "автори")} · {countPhrase(workCount, "произведение", "произведения")}</p>
        <Link href="/literatura" prefetch={true} className="inline-flex min-h-11 items-center text-label text-primary underline underline-offset-4">Всички произведения</Link>
      </> : undefined}
    />

    {authors.length === 0
      ? <div className="max-w-reading space-y-4">
        <Feedback>Все още няма публикувани автори. Подготвяме проверени учебни материали.</Feedback>
        <Link href="/uchi" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Към учебните материали</Link>
      </div>
      : view === "timeline" ? <section aria-labelledby="timeline-heading" className="space-y-8">
        <ViewSwitch view={view} />
        <div className="max-w-reading space-y-2">
          <h2 id="timeline-heading">Хронология на произведенията</h2>
          <p>Произведенията по година на създаване или първо издание, по десетилетия. На хронологията са само години, проверени от редакторите.</p>
        </div>
        <LiteratureTimeline {...await listTimelineWorks()} />
      </section>
      : view === "map" ? <section aria-labelledby="author-map-heading" className="space-y-8">
        <ViewSwitch view={view} />
        <div className="max-w-reading space-y-2">
          <h2 id="author-map-heading">Автори и произведения</h2>
          <p>Всяка линия свързва автор с негово публикувано произведение. Авторите са подредени по азбучен ред.</p>
        </div>
        <AuthorWorkMap authors={await listAuthorWorkConnections()} />
      </section>
      : <>
        <ViewSwitch view={view} />
        {groups.length > 1 && <nav aria-label="Автори по буква">
          <ol className="flex flex-wrap gap-2">{groups.map(({ initial }) => <li key={initial}>
            <a href={`#${letterAnchor(initial)}`} className="inline-flex size-11 items-center justify-center rounded-md border border-border-control bg-canvas text-label text-ink hover:bg-surface-soft">{initial}</a>
          </li>)}</ol>
        </nav>}
        <div className="space-y-12">
          {groups.map(({ initial, items }) => <section key={initial} id={letterAnchor(initial)} aria-labelledby={`${letterAnchor(initial)}-heading`} className="scroll-mt-8 space-y-4">
            <h2 id={`${letterAnchor(initial)}-heading`} className="flex items-center gap-4 text-display-md">
              <span>{initial}</span><span aria-hidden="true" className="h-px flex-1 bg-hairline" />
            </h2>
            <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {items.map((author) => <li key={author.slug} className="learning-scroll-reveal min-w-0">
                <LearningCard kind="author" slug={author.slug} href={`/avtori/${encodeURIComponent(author.slug)}`} title={author.name}
                  titleLevel="h3" eyebrow={author.publishedWorkCount > 0 ? countPhrase(author.publishedWorkCount, "произведение", "произведения") : "Все още без публикувани произведения"}
                  actionLabel="Към автора">
                  {author.contextPreview && <p className="line-clamp-3 [overflow-wrap:anywhere]">{author.contextPreview}</p>}
                </LearningCard>
              </li>)}
            </ul>
          </section>)}
        </div>
      </>}
  </div>;
}
