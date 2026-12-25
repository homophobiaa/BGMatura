import type { ReactNode } from "react";

import { CountUp, isCountableNumber } from "./count-up";

/** A short fact shown under a page's heading, for example „12 произведения“. */
export interface HeroFact {
  readonly value: string;
  readonly label: string;
}

/** A shortcut link beside the facts. Underlined, as every text link (DESIGN.md 7). */
export const heroLinkClass =
  "inline-flex min-h-11 items-center gap-2 text-label text-primary underline underline-offset-4 hover:text-primary-active";

/**
 * The plain opening of a page: breadcrumbs, the heading, a lede, and optional facts and actions, straight
 * on the paper. Pages about a work open with its scene instead (DESIGN.md 6: no shared banner). The
 * heading is in its final place at first paint and never animates (DESIGN.md 10.6).
 */
export function PageHero({ breadcrumbs, title, headingId, headingFocusable = false, lede, facts = [], actions, children }: {
  breadcrumbs?: ReactNode;
  title: string;
  headingId?: string;
  /** Lets client navigation move focus to the heading (FocusHeadingOnNavigation). */
  headingFocusable?: boolean;
  lede: ReactNode;
  facts?: readonly HeroFact[] | undefined;
  actions?: ReactNode;
  /** Anything that belongs to the opening, below the actions, such as a banner. */
  children?: ReactNode;
}) {
  return <header className="space-y-3">
    {breadcrumbs}
    <h1 id={headingId} tabIndex={headingFocusable ? -1 : undefined} className="text-display-xl">{title}</h1>
    <div className="max-w-reading text-body-lg">{lede}</div>
    {(facts.length > 0 || actions) && <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
      {facts.map((fact) => <p key={fact.label} className="inline-flex items-baseline gap-1.5">
        <span className="font-serif text-title text-ink">{isCountableNumber(fact.value) ? <CountUp value={Number(fact.value)} /> : fact.value}</span>
        <span className="text-body text-muted">{fact.label}</span>
      </p>)}
      {actions}
    </div>}
    {children}
  </header>;
}
