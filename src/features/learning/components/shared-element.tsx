import { ViewTransition, type ReactElement } from "react";

import { learningTransitionName, type LearningRecordKind, type SharedElementPart } from "./transition-names";

/**
 * Marks an element that morphs between a catalog card and its detail page header. React's
 * <ViewTransition> pairs elements with the same name across a client navigation; the
 * `learning-title` and `learning-picture` classes carry the timing and the reduced-motion rules in
 * src/app/learning-motion.css. `default="none"` keeps the element still in unrelated transitions.
 * Browsers without the View Transitions API simply navigate without animation.
 */
export function SharedElement({ kind, slug, part, share = `learning-${part}`, children }: {
  kind: LearningRecordKind;
  slug: string;
  part: SharedElementPart;
  /** The classes for src/app/learning-motion.css. The place the visitor arrives at decides. */
  share?: string;
  /** A single DOM element: the name is applied to it, never to a wrapper. */
  children: ReactElement;
}) {
  return <ViewTransition name={learningTransitionName(kind, slug, part)} share={share} default="none">
    {children}
  </ViewTransition>;
}
