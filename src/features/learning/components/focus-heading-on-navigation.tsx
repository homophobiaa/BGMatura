"use client";

import { useEffect } from "react";

/**
 * After a client-side navigation, moves keyboard and screen reader focus to the new page's
 * main heading, so the reader starts at the content instead of at the link they left.
 * Next.js already announces the new page title. On the page the browser loaded first, focus
 * stays where the browser put it, so the skip link remains the first stop.
 */
export function FocusHeadingOnNavigation({ headingId }: { headingId: string }) {
  useEffect(() => {
    const [documentNavigation] = performance.getEntriesByType("navigation");
    if (!documentNavigation || documentNavigation.name === window.location.href) return;
    document.getElementById(headingId)?.focus({ preventScroll: true });
  }, [headingId]);
  return null;
}
