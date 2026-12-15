import type { ReactNode } from "react";

import { HeroIllustration, type HeroIllustrationKind } from "./hero-illustration";

/**
 * What a catalog shows while it has nothing published (or nothing matches): a small drawing, the
 * message, and ways on. It is a status message, so screen readers hear it as such.
 * Styles: `.empty-state` in src/app/public-surfaces.css.
 */
export function EmptyState({ illustration, children, actions }: {
  illustration: HeroIllustrationKind;
  children: ReactNode;
  /** Links that lead somewhere useful instead. */
  actions?: ReactNode;
}) {
  return <div className="empty-state reveal-zoom">
    <HeroIllustration kind={illustration} quick className="size-20 md:size-24" />
    <div className="max-w-reading space-y-3">
      <div role="status" className="text-body-lg text-ink">{children}</div>
      {actions && <div className="flex flex-wrap gap-x-6">{actions}</div>}
    </div>
  </div>;
}
