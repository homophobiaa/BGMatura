import type { ReactNode } from "react";

import { AmbientMotionToggle } from "./ambient-motion-toggle";
import { CountUp, isCountableNumber } from "./count-up";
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
 * first paint and never animates (DESIGN.md 10.6); the eyebrow, facts, actions, and drawing arrive
 * after it, whole-number facts count up, and the decorative layers (orbs, dotted grid, drawing) drift
 * at their own speeds as the page scrolls away (#255). The drawing then keeps gently moving, with a pause
 * control beside it (#268, src/app/hero-ambient.css). The lede and heading never move.
 * Styles: `.hero-panel`, `.enter-stagger`, `.stroke-draw` in src/app/public-surfaces.css;
 * `.hero-orb`, `.hero-sheen`, `.hero-eyebrow`, `.count-up` in src/app/scroll-motion.css.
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
      <span aria-hidden="true" className="hero-orb hero-orb-a" />
      <span aria-hidden="true" className="hero-orb hero-orb-b" />
      <span aria-hidden="true" className="hero-sheen" />
      <div className="min-w-0 space-y-4">
        {eyebrow && <p className="hero-eyebrow inline-flex items-center gap-2 text-label text-primary">
          <span aria-hidden="true" className="hero-eyebrow-dot size-2 rounded-pill bg-coral-decorative" />{eyebrow}
        </p>}
        <h1 id={headingId} tabIndex={headingFocusable ? -1 : undefined} className="text-display-xl">{title}</h1>
        <div className="max-w-reading text-body-lg">{lede}</div>
        {(facts.length > 0 || actions) && <div className="enter-stagger flex flex-wrap items-center gap-3 pt-2 [--enter-start:120ms]">
          {facts.map((fact) => <p key={fact.label} className="inline-flex items-baseline gap-2 rounded-pill border border-hairline bg-canvas px-4 py-2">
            <span className="font-serif text-title text-ink">{isCountableNumber(fact.value) ? <CountUp value={Number(fact.value)} /> : fact.value}</span>
            <span className="text-caption text-muted">{fact.label}</span>
          </p>)}
          {actions}
        </div>}
        {children}
      </div>
      <div className="hero-art relative hidden shrink-0 md:block">
        <HeroIllustration kind={illustration} quick={quickIllustration} ambient className="size-44 lg:size-52" />
        <AmbientMotionToggle />
      </div>
    </div>
  </header>;
}
