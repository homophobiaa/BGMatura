"use client";

import { useEffect } from "react";

import { prefersReducedMotion } from "@/lib/reduced-motion";

const pendingAttribute = "data-reading-pending";

/**
 * Kinetic reading typography (#186). Headings below the first screen reveal line by line (a
 * top-to-bottom wipe), and the labels of example blocks get a highlight that sweeps across them,
 * each once, as they enter at the bottom edge of the viewport: before the reader gets to them.
 *
 * Only elements that start below the fold are touched, so nothing visible at first paint ever
 * fades, and the markup is the finished state: without JavaScript or with reduced motion this
 * does nothing. Jumping to an anchor shows everything at once, so a heading is never revealed
 * while someone is looking at it. Styles: src/app/learning-motion.css.
 */
export function RevealOnApproach({ containerId }: { containerId: string }) {
  useEffect(() => {
    const container = document.getElementById(containerId);
    if (!container || prefersReducedMotion() || typeof IntersectionObserver === "undefined") return;

    const targets = [...container.querySelectorAll<HTMLElement>("h2, h3, .reading-highlight")]
      .filter((element) => element.getBoundingClientRect().top > window.innerHeight);

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.removeAttribute(pendingAttribute);
        observer.unobserve(entry.target);
      }
    });

    const showEverything = () => {
      container.setAttribute("data-reading-settled", "");
      for (const target of targets) target.removeAttribute(pendingAttribute);
      observer.disconnect();
    };

    for (const target of targets) {
      target.setAttribute(pendingAttribute, "");
      observer.observe(target);
    }
    // Following any in-page link (the table of contents, a skip link) settles the page first.
    function onClick(event: MouseEvent) {
      if (event.target instanceof Element && event.target.closest('a[href^="#"]')) showEverything();
    }
    window.addEventListener("hashchange", showEverything);
    document.addEventListener("click", onClick, true);
    return () => {
      showEverything();
      window.removeEventListener("hashchange", showEverything);
      document.removeEventListener("click", onClick, true);
    };
  }, [containerId]);
  return null;
}
