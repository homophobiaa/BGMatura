"use client";

import { usePathname } from "next/navigation";
import { ViewTransition, type ReactNode } from "react";

import { pageTransitionKey } from "@/lib/route-motion";

/**
 * The page transition of every client navigation (#254). Next.js runs <Link> navigations as React
 * transitions, so when the key below changes React runs a View Transition: the old page leaves with
 * `page-exit` and the new one arrives with `page-enter` (src/app/site-motion.css). The site header
 * is outside this boundary and has its own transition name, so it stays put.
 *
 * `default="none"` keeps everything else still: server actions, refreshes, and query-string changes
 * on the same page never animate, so the exam and practice screens get no motion from this. The
 * named catalog-card morph (SharedElement) still pairs across the boundary. Without the View
 * Transitions API, or on back/forward, pages swap instantly.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return <ViewTransition key={pageTransitionKey(pathname)} enter="page-enter" exit="page-exit" default="none">
    <div className="page-transition">{children}</div>
  </ViewTransition>;
}
