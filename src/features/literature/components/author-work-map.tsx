import Link from "next/link";

import { countPhrase } from "@/features/learning/catalog-text";
import type { AuthorWorkConnections } from "@/features/literature/server/authors";

/** Each work node is this tall, with this gap, so the connecting curves can be computed on the server. */
const workNodeHeight = 56;
const workNodeGap = 8;

/** Vertical centre of the work at `index` in a column of fixed-height nodes. */
export function workNodeCentre(index: number): number {
  return index * (workNodeHeight + workNodeGap) + workNodeHeight / 2;
}

export function workColumnHeight(workCount: number): number {
  return workCount * workNodeHeight + Math.max(workCount - 1, 0) * workNodeGap;
}

/**
 * The SVG path from the author (the middle of the left edge) to one work (right edge). The
 * view box is 100 units wide and stretched to the column, so strokes use non-scaling-stroke.
 */
export function connectionPath(workIndex: number, workCount: number): string {
  const authorY = workColumnHeight(workCount) / 2;
  const workY = workNodeCentre(workIndex);
  return `M0 ${authorY} C50 ${authorY} 50 ${workY} 100 ${workY}`;
}

/**
 * Authors and their works as a map of linked nodes (#185). The markup is an ordered list of
 * authors, each with a list of links to their works, so keyboard and screen reader users get
 * the same information; the connecting curves are decorative SVG drawn with the scroll on wide
 * screens (src/app/learning-motion.css). Order is alphabetical; the timeline view orders works by year.
 */
export function AuthorWorkMap({ authors }: { authors: AuthorWorkConnections[] }) {
  return <ol aria-label="Автори и техните произведения" className="space-y-8 sm:space-y-6">
    {authors.map((author) => {
      const height = workColumnHeight(author.works.length);
      return <li key={author.slug} className="author-map-row grid items-center gap-3 sm:grid-cols-[minmax(0,12rem)_4rem_minmax(0,1fr)] sm:gap-0 md:grid-cols-[minmax(0,15rem)_8rem_minmax(0,1fr)]">
        <div className="relative rounded-lg bg-surface-card px-4 py-3">
          <Link href={`/avtori/${encodeURIComponent(author.slug)}`} className="inline-flex min-h-11 items-center font-serif text-title text-primary underline underline-offset-4 [overflow-wrap:anywhere]">{author.name}</Link>
          <p className="text-caption text-muted">{countPhrase(author.works.length, "произведение", "произведения")}</p>
        </div>
        {author.works.length > 0
          ? <>
            <svg aria-hidden="true" focusable="false" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none"
              className="author-map-lines hidden w-full overflow-visible text-coral-decorative sm:block" style={{ height }}>
              {author.works.map((work, index) => <path key={work.slug} d={connectionPath(index, author.works.length)}
                fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />)}
            </svg>
            <ul aria-label={`Произведения: ${author.name}`} className="author-map-works ml-4 space-y-2 border-l-2 border-hairline pl-4 sm:ml-0 sm:border-0 sm:pl-0">
              {author.works.map((work) => <li key={work.slug} className="relative flex h-14 min-w-0 items-center rounded-md border border-hairline bg-canvas px-3 before:absolute before:-left-1.5 before:hidden before:size-3 before:rounded-full before:bg-coral-decorative sm:before:block">
                <Link href={`/literatura/${encodeURIComponent(work.slug)}`} className="line-clamp-2 text-label text-primary underline underline-offset-4 after:absolute after:inset-0 after:rounded-md [overflow-wrap:anywhere]">{work.title}</Link>
              </li>)}
            </ul>
          </>
          : <p className="text-caption text-muted sm:col-span-2 sm:pl-6">Все още няма публикувани произведения.</p>}
      </li>;
    })}
  </ol>;
}
