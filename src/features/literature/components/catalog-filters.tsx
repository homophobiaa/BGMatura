"use client";

import { SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { catalogAddress, type CatalogFilters } from "@/features/literature/catalog-filters";
import type { SchoolYear } from "@/features/topics/school-year";

/** Long enough for a word to be typed without a request for every letter. */
const typingPauseMilliseconds = 250;

const schoolYears: readonly { value: SchoolYear | null; label: string }[] = [
  { value: null, label: "Всички" }, { value: 11, label: "11. клас" }, { value: 12, label: "12. клас" },
];

/**
 * The search and filters of the literature catalogue. Every change replaces the address, and the server answers
 * with the new list, so a selection can be shared or reloaded. Without JavaScript it is a plain GET form.
 */
export function LiteratureFilters({ filters, authors, genres, topics }: {
  filters: CatalogFilters;
  authors: { name: string; slug: string }[];
  genres: string[];
  topics: { title: string; slug: string }[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const typing = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [selection, setSelection] = useState(filters);
  const [shown, setShown] = useState(filters);
  const [requested, setRequested] = useState<string | null>(null);
  const [moreOpen, setMoreOpen] = useState(Boolean(filters.topic || filters.author || filters.genre));

  // A link on the page (a theme, "clear") changed the address. An answer to this form's own request is not one:
  // the student may have typed on in the meantime.
  if (catalogAddress(filters) !== catalogAddress(shown)) {
    setShown(filters);
    if (catalogAddress(filters) === requested) setRequested(null);
    else if (!pending) setSelection(filters);
  }

  useEffect(() => () => clearTimeout(typing.current), []);

  function show(next: CatalogFilters) {
    clearTimeout(typing.current);
    const address = catalogAddress(next);
    setRequested(address);
    startTransition(() => router.replace(address, { scroll: false }));
  }

  function change(changes: Partial<CatalogFilters>) {
    const next = { ...selection, ...changes };
    setSelection(next);
    show(next);
  }

  function type(query: string) {
    const next = { ...selection, query };
    setSelection(next);
    clearTimeout(typing.current);
    typing.current = setTimeout(() => show(next), typingPauseMilliseconds);
  }

  return <form action="/literatura" method="get" role="search" aria-label="Търсене в литературата" className="catalog-filters"
    data-pending={pending ? "" : undefined} onSubmit={(event) => { event.preventDefault(); show(selection); }}>
    <div className="catalog-filters-main">
      <div className="min-w-0 flex-1 basis-72"><label className="sr-only" htmlFor="literature-query">Заглавие или автор</label>
        <Input id="literature-query" type="search" name="q" maxLength={200} value={selection.query} autoComplete="off"
          onChange={(event) => type(event.target.value)} placeholder="Заглавие или автор" /></div>
      <fieldset className="school-year-choice">
        <legend className="sr-only">Клас</legend>
        {schoolYears.map(({ value, label }) => <label key={label}>
          <input type="radio" name="class" value={value ?? ""} checked={selection.schoolYear === value} onChange={() => change({ schoolYear: value, topic: "" })} />
          <span>{label}</span>
        </label>)}
      </fieldset>
      <button type="button" className="catalog-filters-toggle" aria-expanded={moreOpen} aria-controls="literature-more-filters" onClick={() => setMoreOpen(!moreOpen)}>
        <SlidersHorizontal aria-hidden="true" className="size-5" />Още филтри
      </button>
    </div>
    <div id="literature-more-filters" className="catalog-filters-more" data-open={moreOpen ? "" : undefined}>
      <div><label htmlFor="literature-topic">Тема</label>
        <Select id="literature-topic" name="topic" value={selection.topic} onChange={(event) => change({ topic: event.target.value, schoolYear: null })}>
          <option value="">Всички теми</option>
          {selection.topic && !topics.some((topic) => topic.slug === selection.topic) && <option value={selection.topic}>Темата не е налична</option>}
          {topics.map((topic) => <option key={topic.slug} value={topic.slug}>{topic.title}</option>)}
        </Select></div>
      <div><label htmlFor="literature-author">Автор</label>
        <Select id="literature-author" name="author" value={selection.author} onChange={(event) => change({ author: event.target.value })}>
          <option value="">Всички автори</option>
          {selection.author && !authors.some((author) => author.slug === selection.author) && <option value={selection.author}>Авторът не е наличен</option>}
          {authors.map((author) => <option key={author.slug} value={author.slug}>{author.name}</option>)}
        </Select></div>
      <div><label htmlFor="literature-genre">Жанр</label>
        <Select id="literature-genre" name="genre" value={selection.genre} onChange={(event) => change({ genre: event.target.value })}>
          <option value="">Всички жанрове</option>
          {selection.genre && !genres.includes(selection.genre) && <option value={selection.genre}>Жанрът не е наличен</option>}
          {genres.map((genre) => <option key={genre} value={genre}>{genre}</option>)}
        </Select></div>
    </div>
    <noscript><Button type="submit">Търси</Button></noscript>
    {catalogAddress(selection) !== "/literatura" && <Link href="/literatura" scroll={false} className="inline-flex min-h-11 items-center self-start text-primary underline underline-offset-4">Изчисти филтрите</Link>}
  </form>;
}
