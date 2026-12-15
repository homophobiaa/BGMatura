import type { ReactNode } from "react";

import { HeroIllustration, type HeroIllustrationKind } from "./hero-illustration";

/** A short fact shown as a chip in a hero, for example „12 произведения“. */
export interface HeroFact {
  readonly value: string;
  readonly label: string;
}

/** A shortcut link beside the facts in a hero. Underlined, as every text link (DESIGN.md 7). */
export const heroLinkClass =
  "inline-flex min-h-11 items-center gap-2 text-label text-primary underline underline-offset-4 hover:text-primary-active";

/**
 * The opening of a public page: breadcrumbs, then a decorated panel with an eyebrow, the page heading,
 * a lede, optional facts and actions, and a line drawing. The heading is in its final place at
 * first paint and never animates (DESIGN.md 10.6); the facts, actions, and drawing arrive after it.
 * Styles: `.hero-panel`, `.enter-stagger`, `.stroke-draw` in src/app/public-surfaces.css.
 */
export function PageHero({ breadcrumbs, eyebrow, title, headingId, headingFocusable = false, lede, facts = [], actions, illustration, quickIllustration = true, children }: {
  breadcrumbs?: ReactNode;
  eyebrow?: string | undefined;
  title: string;
  headingId?: string;
  /** Lets client navigation move focus to the heading (FocusHeadingOnNavigation). */
  headingFocusable?: boolean;
  lede: ReactNode;
  facts?: readonly HeroFact[] | undefined;
  actions?: ReactNode;
  illustration: HeroIllustrationKind;
  /** Content-tier pages keep the drawing within `moderate`; showcase pages may draw it slowly. */
  quickIllustration?: boolean;
  /** Anything that belongs to the opening, below the actions, such as a banner. */
  children?: ReactNode;
}) {
  return <header className="space-y-6">
    {breadcrumbs}
    <div className="hero-panel grid gap-6 p-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-10 md:p-10">
      <div className="min-w-0 space-y-4">
        {eyebrow && <p className="inline-flex items-center gap-2 text-label text-primary">
          <span aria-hidden="true" className="size-2 rounded-pill bg-coral-decorative" />{eyebrow}
        </p>}
        <h1 id={headingId} tabIndex={headingFocusable ? -1 : undefined} className="text-display-xl">{title}</h1>
        <div className="max-w-reading text-body-lg">{lede}</div>
        {(facts.length > 0 || actions) && <div className="enter-stagger flex flex-wrap items-center gap-3 pt-2 [--enter-start:120ms]">
          {facts.map((fact) => <p key={fact.label} className="inline-flex items-baseline gap-2 rounded-pill border border-hairline bg-canvas px-4 py-2">
            <span className="font-serif text-title text-ink">{fact.value}</span>
            <span className="text-caption text-muted">{fact.label}</span>
          </p>)}
          {actions}
        </div>}
        {children}
      </div>
      <HeroIllustration kind={illustration} quick={quickIllustration}
        className="hidden size-44 shrink-0 md:block lg:size-52" />
    </div>
  </header>;
}
