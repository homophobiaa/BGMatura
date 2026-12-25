"use client";

import { useEffect } from "react";

import { prefersReducedMotion } from "@/lib/reduced-motion";

/**
 * Pressing a `Button` plays a ripple from the pressed point on its `::after` (#256). Installed once in the
 * root layout. It is decoration: nothing here changes layout, focus, or what a control does. With reduced
 * motion, and on exam and practice screens (`data-motion-tier="focus"`), it does nothing.
 */
export function PointerEffects() {
  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      if (!(event.target instanceof Element) || prefersReducedMotion()) return;
      const button = event.target.closest<HTMLElement>('[data-slot="button"]');
      if (!button || button.closest('[data-motion-tier="focus"]') || button.matches(":disabled, [aria-disabled='true']")) return;
      const box = button.getBoundingClientRect();
      button.style.setProperty("--ripple-x", `${event.clientX - box.left}px`);
      button.style.setProperty("--ripple-y", `${event.clientY - box.top}px`);
      button.animate(
        [{ opacity: 1, scale: 0 }, { opacity: 0, scale: 1 }],
        { pseudoElement: "::after", duration: 600, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
      );
    }

    document.addEventListener("pointerdown", onPointerDown, { passive: true });
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);
  return null;
}
