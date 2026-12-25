import type { ReactNode } from "react";

import { BackToTop } from "@/components/back-to-top";
import { PageHero, type HeroFact } from "@/components/page-hero";

import { FocusHeadingOnNavigation } from "./focus-heading-on-navigation";

export const catalogHeadingId = "catalog-title";

/**
 * The opening of a catalog: breadcrumbs and the shared page hero with the heading, a one-line
 * explanation, counts of what is published, and shortcuts.
 */
export function CatalogIntro({ breadcrumbs, title, lede, facts, actions }: {
  breadcrumbs: ReactNode;
  title: string;
  lede: string;
  /** Counts of published content. Leave out a count of 0: the empty state below says it better. */
  facts?: readonly HeroFact[];
  actions?: ReactNode;
}) {
  return <>
    <PageHero breadcrumbs={breadcrumbs} title={title} headingId={catalogHeadingId} headingFocusable
      lede={<p>{lede}</p>} facts={facts} actions={actions} />
    <FocusHeadingOnNavigation headingId={catalogHeadingId} />
    {/* Catalogs run long: a way back to the filters and the top once the reader is a screen down. */}
    <BackToTop headingId={catalogHeadingId} />
  </>;
}
