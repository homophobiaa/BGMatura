import type { ReactNode } from "react";

/** A shortcut link beside the facts. Underlined, as every text link (DESIGN.md 7). */
export const heroLinkClass =
  "inline-flex min-h-11 items-center gap-2 text-label text-primary underline underline-offset-4 hover:text-primary-active";

/**
 * The plain opening of a page: breadcrumbs, the heading, a lede, and optional actions, straight
 * on the paper. Pages about a work open with its scene instead (DESIGN.md 6: no shared banner). The
 * heading is in its final place at first paint and never animates (DESIGN.md 10.6).
 */
export function PageHero({ breadcrumbs, title, headingId, headingFocusable = false, lede, actions, children }: {
  breadcrumbs?: ReactNode;
  title: string;
  headingId?: string;
  /** Lets client navigation move focus to the heading (FocusHeadingOnNavigation). */
  headingFocusable?: boolean;
  lede: ReactNode;
  actions?: ReactNode;
  /** Anything that belongs to the opening, below the actions, such as a banner. */
  children?: ReactNode;
}) {
  return <header className="space-y-3">
    {breadcrumbs}
    <h1 id={headingId} tabIndex={headingFocusable ? -1 : undefined} className="text-display-xl">{title}</h1>
    <div className="max-w-reading text-body-lg">{lede}</div>
    {actions && <div className="flex flex-wrap items-center gap-x-6 gap-y-1">{actions}</div>}
    {children}
  </header>;
}
