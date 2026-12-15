import { ViewTransition, type ReactElement } from "react";

import { learningTransitionName, type LearningRecordKind, type SharedElementPart } from "./transition-names";

/**
 * Marks an element that morphs between a catalog card and its detail page header. React's
 * <ViewTransition> pairs elements with the same name across a client navigation; the
 * `learning-morph` class carries the timing and the reduced-motion rules in
 * src/app/learning-motion.css. `default="none"` keeps the element still in unrelated transitions.
 * Browsers without the View Transitions API simply navigate without animation.
 */
export function SharedElement({ kind, slug, part, children }: {
  kind: LearningRecordKind;
  slug: string;
  part: SharedElementPart;
  /** A single DOM element: the name is applied to it, never to a wrapper. */
  children: ReactElement;
}) {
  return <ViewTransition name={learningTransitionName(kind, slug, part)} share="learning-morph" default="none">
    {children}
  </ViewTransition>;
}
