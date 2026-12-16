"use client";

import { ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";

import { prefersReducedMotion } from "@/lib/reduced-motion";

/**
 * A round "back to top" button for long reading pages (#256). It appears once the reader is more
 * than one screen down and is `inert` while hidden, so it is never focusable unseen. Pressing it
 * scrolls to the top (smoothly when motion is welcome) and moves focus to the page heading, or to the
 * main content, so keyboard and screen reader users land where the page starts.
 * Styles: `.back-to-top` in src/app/micro-interactions.css.
 */
export function BackToTop({ headingId }: { headingId?: string }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let frame = 0;
    function update() {
      frame = 0;
      setVisible(window.scrollY > window.innerHeight);
    }
    function onScroll() {
      if (frame === 0) frame = window.requestAnimationFrame(update);
    }
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  function backToTop() {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    const target = (headingId ? document.getElementById(headingId) : null) ?? document.getElementById("main-content");
    target?.focus({ preventScroll: true });
  }

  return <button type="button" aria-label="Към началото на страницата" data-visible={visible ? "" : undefined}
    inert={!visible} onClick={backToTop} className="back-to-top">
    <ArrowUp aria-hidden="true" className="size-5" />
  </button>;
}
