import type { Metadata } from "next";
import { connection } from "next/server";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { LiveSearch } from "@/features/search/components/live-search";
import { maximumQueryLength, parseSearchQuery } from "@/features/search/matching";
import { searchPublishedContent } from "@/features/search/server/search";

export const metadata: Metadata = {
  title: "Търсене",
  description: "Търси автори, произведения и уроци за подготовка за ДЗИ по БЕЛ.",
  // Result pages are endless variations of one page; the catalogs are what search engines should index.
  robots: { index: false, follow: true },
};

export default async function SearchPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection();
  const raw = (await searchParams).q;
  const query = parseSearchQuery(raw);
  const typed = (Array.isArray(raw) ? raw[0] : raw)?.slice(0, maximumQueryLength) ?? "";

  return <div className="mx-auto max-w-[46rem] space-y-6">
    <Breadcrumbs items={[{ label: "Начало", href: "/" }, { label: "Търсене" }]} />
    <h1>Търсене</h1>
    {/* Keyed by the address: another search from the header starts this page anew. */}
    <LiveSearch key={typed} initialText={typed} initialHits={query ? await searchPublishedContent(query) : []} autoFocus={!query} />
  </div>;
}
