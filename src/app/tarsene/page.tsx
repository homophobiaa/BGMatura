import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { BookOpen, GraduationCap, Search, UserRound, type LucideIcon } from "lucide-react";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { PageHero } from "@/components/page-hero";
import { Button } from "@/components/ui/button";
import { maximumQueryLength, normalizeForSearch, parseSearchQuery, type SearchHit, type SearchKind } from "@/features/search/matching";
import { searchPublishedContent } from "@/features/search/server/search";

export const metadata: Metadata = {
  title: "Търсене — BG Matura",
  description: "Търси автори, произведения и уроци за подготовка за ДЗИ по БЕЛ.",
  // Result pages are endless variations of one page; the catalogs are what search engines should index.
  robots: { index: false, follow: true },
};

const groups: readonly { kind: SearchKind; heading: string; icon: LucideIcon }[] = [
  { kind: "author", heading: "Автори", icon: UserRound },
  { kind: "work", heading: "Произведения", icon: BookOpen },
  { kind: "lesson", heading: "Уроци по български език", icon: GraduationCap },
];

const suggestions = ["Ботев", "Вазов", "Под игото", "пунктуация", "есе"];

export default async function SearchPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection();
  const raw = (await searchParams).q;
  const query = parseSearchQuery(raw);
  const typed = (Array.isArray(raw) ? raw[0] : raw)?.slice(0, maximumQueryLength) ?? "";
  const hits = query ? await searchPublishedContent(query) : [];

  return <div className="learning-reveal space-y-10">
    <PageHero breadcrumbs={<Breadcrumbs items={[{ label: "Учи", href: "/uchi" }, { label: "Търсене" }]} />}
      title="Търсене" illustration="search"
      lede={<p>Намери автор, произведение или урок по име или по дума от текста.</p>}>
      <form role="search" action="/tarsene" className="flex max-w-reading flex-col gap-3 sm:flex-row">
        <label htmlFor="search-query" className="sr-only">Какво търсиш?</label>
        <div className="relative flex-1">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted" />
          <input id="search-query" name="q" type="search" defaultValue={typed} maxLength={maximumQueryLength} autoFocus={!query}
            placeholder="Автор, творба или урок"
            className="min-h-12 w-full rounded-md border border-border-control bg-canvas pl-10 pr-3 text-body text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" />
        </div>
        <Button type="submit" className="min-h-12">Търси</Button>
      </form>
    </PageHero>

    {query ? <Results query={query} hits={hits} /> : <Suggestions tooShort={typed.trim().length > 0} />}
  </div>;
}

function Suggestions({ tooShort }: { readonly tooShort: boolean }) {
  return <section aria-labelledby="suggestions-heading" className="max-w-reading space-y-3">
    <h2 id="suggestions-heading" className="section-heading text-title">{tooShort ? "Напиши поне 2 букви" : "Опитай с"}</h2>
    <ul className="flex flex-wrap gap-2">
      {suggestions.map((suggestion) => <li key={suggestion}>
        <Link href={`/tarsene?q=${encodeURIComponent(suggestion)}`} className="inline-flex min-h-11 items-center rounded-full border border-border-control px-4 text-label text-ink hover:bg-surface-soft">{suggestion}</Link>
      </li>)}
    </ul>
  </section>;
}

function Results({ query, hits }: { readonly query: string; readonly hits: readonly SearchHit[] }) {
  if (hits.length === 0) {
    return <section aria-live="polite" className="max-w-reading space-y-3 rounded-lg bg-surface-soft p-6">
      <h2 className="text-title">Няма резултати за „{query}“</h2>
      <p>Провери правописа, опитай с по-кратка дума или разгледай <Link href="/literatura" className="text-primary underline underline-offset-4">литературата</Link> и <Link href="/balgarski-ezik" className="text-primary underline underline-offset-4">уроците по български език</Link>.</p>
    </section>;
  }
  return <div className="space-y-10">
    <p aria-live="polite" className="text-muted">{hits.length === 1 ? "1 резултат" : `${hits.length} резултата`} за „{query}“</p>
    {groups.map(({ kind, heading, icon: Icon }) => {
      const group = hits.filter((hit) => hit.kind === kind);
      if (group.length === 0) return null;
      return <section key={kind} aria-labelledby={`results-${kind}`} className="space-y-4">
        <h2 id={`results-${kind}`} className="section-heading flex items-center gap-2 text-title"><Icon aria-hidden="true" className="size-5 text-primary" /> {heading} <span className="text-caption text-muted">({group.length})</span></h2>
        <ul className="grid gap-3 md:grid-cols-2">
          {group.map((hit) => <li key={hit.href} className="learning-scroll-reveal">
            <Link href={hit.href} className="group block h-full rounded-lg border border-hairline bg-surface-card p-5 transition-[translate,box-shadow] duration-[var(--duration-quick)] hover:shadow-md motion-safe:hover:-translate-y-0.5">
              <span className="block font-serif text-title text-ink group-hover:text-primary"><Highlighted text={hit.title} query={query} /></span>
              {hit.subtitle ? <span className="mt-1 block text-caption text-muted">{hit.subtitle}</span> : null}
              {hit.excerpt ? <span className="mt-3 block text-body text-ink"><Highlighted text={hit.excerpt} query={query} /></span> : null}
            </Link>
          </li>)}
        </ul>
      </section>;
    })}
  </div>;
}

/** Marks each query word in the text; matching is case-insensitive like the search itself. */
function Highlighted({ text, query }: { readonly text: string; readonly query: string }) {
  const words = normalizeForSearch(query).split(" ").filter((word) => word.length >= 2);
  const lower = text.toLocaleLowerCase("bg");
  const parts: { text: string; marked: boolean }[] = [];
  let position = 0;
  while (position < text.length) {
    let next = -1;
    let length = 0;
    for (const word of words) {
      const index = lower.indexOf(word, position);
      if (index >= 0 && (next < 0 || index < next)) { next = index; length = word.length; }
    }
    if (next < 0) { parts.push({ text: text.slice(position), marked: false }); break; }
    if (next > position) parts.push({ text: text.slice(position, next), marked: false });
    parts.push({ text: text.slice(next, next + length), marked: true });
    position = next + length;
  }
  return <>{parts.map((part, index) => part.marked
    ? <mark key={index} className="rounded-sm bg-[color-mix(in_srgb,var(--color-coral-decorative)_30%,transparent)] px-0.5 text-inherit">{part.text}</mark>
    : <span key={index}>{part.text}</span>)}</>;
}
