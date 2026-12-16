import type { ReactNode } from "react";

import type { HeroIllustrationKind } from "@/components/hero-illustration";
import { BackToTop } from "@/components/back-to-top";
import { PageHero, type HeroFact } from "@/components/page-hero";

import { FocusHeadingOnNavigation } from "./focus-heading-on-navigation";

export const catalogHeadingId = "catalog-title";

/**
 * The opening of a catalog: breadcrumbs and the shared page hero with the heading, a one-line
 * explanation, counts of what is published, and shortcuts. The heading is in its final place at
 * first paint; only the facts and the drawing arrive after it.
 */
export function CatalogIntro({ breadcrumbs, eyebrow, title, lede, illustration, facts, actions }: {
  breadcrumbs: ReactNode;
  eyebrow?: string;
  title: string;
  lede: string;
  illustration: HeroIllustrationKind;
  /** Counts of published content. Leave out a count of 0: the empty state below says it better. */
  facts?: readonly HeroFact[];
  actions?: ReactNode;
}) {
  return <>
    <PageHero breadcrumbs={breadcrumbs} eyebrow={eyebrow} title={title} headingId={catalogHeadingId} headingFocusable
      lede={<p>{lede}</p>} facts={facts} actions={actions} illustration={illustration} />
    <FocusHeadingOnNavigation headingId={catalogHeadingId} />
    {/* Catalogs run long: a way back to the filters and the top once the reader is a screen down. */}
    <BackToTop headingId={catalogHeadingId} />
  </>;
}
