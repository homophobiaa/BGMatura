import type { ReactNode } from "react";

import { FocusHeadingOnNavigation } from "./focus-heading-on-navigation";
import { LearningLineArt } from "./line-art";

export const catalogHeadingId = "catalog-title";

/**
 * The opening of a learning catalog: breadcrumbs, the page heading, a one-line explanation,
 * and an optional panel of facts and shortcuts. The heading is in its final place at first
 * paint; nothing here animates.
 */
export function CatalogIntro({ breadcrumbs, title, lede, aside }: {
  breadcrumbs: ReactNode;
  title: string;
  lede: string;
  aside?: ReactNode;
}) {
  return <header className="space-y-6">
    {breadcrumbs}
    <div className="grid items-end gap-6 md:grid-cols-[minmax(0,1fr)_auto]">
      <div className="max-w-reading space-y-4">
        <h1 id={catalogHeadingId} tabIndex={-1} className="text-display-lg">{title}</h1>
        <p className="text-body-lg">{lede}</p>
      </div>
      {aside && <div className="flex items-end gap-4">
        <LearningLineArt kind="catalog" className="hidden size-20 shrink-0 md:block" />
        <div className="space-y-1">{aside}</div>
      </div>}
    </div>
    <FocusHeadingOnNavigation headingId={catalogHeadingId} />
  </header>;
}
