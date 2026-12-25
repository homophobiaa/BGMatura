/**
 * Names for the shared-element page transitions between a catalog card and its detail page
 * (#184, #306). A card and the header it opens into must use the same name, and a name may
 * appear only once on a page, so names are derived from the record's unique slug and kind.
 */
export type LearningRecordKind = "work" | "author" | "lesson" | "exam";
export type SharedElementPart = "picture" | "title";

export function learningTransitionName(kind: LearningRecordKind, slug: string, part: SharedElementPart): string {
  // view-transition-name must be a CSS identifier. Slugs are letters, digits, and hyphens,
  // but anything else is replaced so a future slug format cannot break the stylesheet.
  const safeSlug = slug.normalize("NFC").replace(/[^\p{L}\p{N}-]/gu, "_");
  return `learning-${kind}-${part}-${safeSlug}`;
}
