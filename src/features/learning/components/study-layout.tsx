import type { ReactNode } from "react";

import { BackToTop } from "@/components/back-to-top";
import type { ContentChapter } from "@/components/learning-content";

import { detailHeadingId } from "./detail-header";
import { ReadingProgress } from "./reading-progress";

/**
 * The body of a study page: the text on the left, and beside it the contents, which mark the part being read, with
 * the way to practise. On a phone the contents come before the text and the practice after it. The text itself
 * never moves (DESIGN.md 10): it is there to be read.
 */
export function StudyLayout({ articleId, chapters, beside, children }: {
  articleId: string;
  chapters: ContentChapter[];
  /** The practice card and notes. Rendered beside the text on wide screens and after it on narrow ones. */
  beside?: ReactNode;
  children: ReactNode;
}) {
  const hasAside = chapters.length > 1 || Boolean(beside);
  return <div className="study-layout" data-aside={hasAside || undefined}>
    <div className="study-aside">
      <ReadingProgress articleId={articleId} chapters={chapters} />
      {beside && <div className="hidden space-y-8 lg:block">{beside}</div>}
    </div>
    <div className="study-text-column">{children}</div>
    {beside && <div className="space-y-6 lg:hidden">{beside}</div>}
    <BackToTop headingId={detailHeadingId} />
  </div>;
}

/** A titled part of the text. */
export function StudySection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return <section aria-labelledby={id}>
    <h2 id={id}>{title}</h2>
    <div className="mt-3">{children}</div>
  </section>;
}

/** Up to this many characters an item is a name or a word, not a sentence. */
const shortItemLength = 40;

/** A list that takes the room it needs: short names stand side by side, sentences go one under another. */
export function StudyItems({ items }: { items: readonly string[] }) {
  if (items.every((item) => item.length <= shortItemLength)) {
    return <ul className="flex flex-wrap gap-2">{items.map((item) => <li key={item} className="rounded-pill bg-surface-card px-4 py-1.5 font-semibold text-ink">{item}</li>)}</ul>;
  }
  return <ul className="study-items">{items.map((item) => <li key={item}>{item}</li>)}</ul>;
}

/** The dark card that leads from the text to the questions. */
export function PracticeCard({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return <section aria-label={title} className="practice-card">
    <h2>{title}</h2>
    <p className="mt-2 text-body-lg">{text}</p>
    <div className="mt-5">{children}</div>
  </section>;
}
