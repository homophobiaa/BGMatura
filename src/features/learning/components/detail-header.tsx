import type { ReactNode } from "react";

import { FocusHeadingOnNavigation } from "./focus-heading-on-navigation";
import { LearningLineArt } from "./line-art";
import { SharedElement } from "./shared-element";
import type { LearningRecordKind } from "./transition-names";

export const detailHeadingId = "learning-page-title";

/**
 * The header of an author, work, or lesson page. Its surface and title are the shared
 * elements its catalog card morphs into (#184). It renders a real <header>, so pages can keep
 * it as the direct child of their <article>.
 */
export function DetailHeader({ kind, slug, eyebrow, title, children }: {
  kind: LearningRecordKind;
  slug: string;
  /** Short context above the title, such as „Автор“ or the lesson's topic. */
  eyebrow: ReactNode;
  title: string;
  /** Metadata and links under the title. */
  children?: ReactNode;
}) {
  return <SharedElement kind={kind} slug={slug} part="surface">
    <header className="relative overflow-hidden rounded-lg bg-surface-card px-4 py-6 sm:pr-40 md:px-8 md:py-10 md:pr-48">
      <LearningLineArt kind={kind} className="absolute right-6 top-1/2 hidden size-28 -translate-y-1/2 sm:block md:right-10 md:size-32" />
      <div className="text-label text-muted">{eyebrow}</div>
      <SharedElement kind={kind} slug={slug} part="title">
        <h1 id={detailHeadingId} tabIndex={-1} className="mt-3 max-w-reading text-display-lg">{title}</h1>
      </SharedElement>
      {children && <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1">{children}</div>}
      <FocusHeadingOnNavigation headingId={detailHeadingId} />
    </header>
  </SharedElement>;
}
