import type { SceneName } from "@/features/scenes/scene-names";

import { formatLifespan } from "./years";

export type TimelineWork = {
  title: string;
  slug: string;
  year: number;
  genre: string | null;
  scene: SceneName;
  /** Null while the author is unpublished: the work is public, the author page is not. */
  author: { name: string; slug: string; birthYear: number | null; deathYear: number | null } | null;
};

export type TimelineDecade = { decade: number; label: string; works: TimelineWork[] };

const titleOrder = new Intl.Collator("bg", { ignorePunctuation: true });

/**
 * Works in time order, grouped by decade ("1880-те"). Only reviewed years are placed; works
 * without one are counted separately by the caller, never guessed.
 */
export function groupTimelineByDecade(works: readonly TimelineWork[]): TimelineDecade[] {
  const sorted = works.toSorted((left, right) => left.year - right.year || titleOrder.compare(left.title, right.title));
  const decades: TimelineDecade[] = [];
  for (const work of sorted) {
    const decade = Math.floor(work.year / 10) * 10;
    const current = decades.at(-1);
    if (current?.decade === decade) current.works.push(work);
    else decades.push({ decade, label: `${decade}-те`, works: [work] });
  }
  return decades;
}

export function authorLifespanLabel(author: TimelineWork["author"]): string | null {
  return author ? formatLifespan(author.birthYear, author.deathYear) : null;
}
