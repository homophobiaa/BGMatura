"use client";

import { useEffect } from "react";

import { prefersReducedMotion } from "@/lib/reduced-motion";

/** How far a card may turn towards the pointer, in degrees. */
const maximumTilt = 3;

/**
 * Pointer-driven micro-interactions (#256), installed once in the root layout:
 *
 * - **Card tilt.** A `.card-lift` on a public page turns towards a mouse pointer by at most
 *   `maximumTilt` degrees. This only sets `--tilt-x` / `--tilt-y`; the transform, its spring, and the
 *   conditions (fine pointer, motion welcome) are in src/app/micro-interactions.css.
 * - **Button ripple.** Pressing a `Button` plays a ripple from the pressed point on its `::after`.
 *
 * Both are decoration: nothing here changes layout, focus, or what a control does. With reduced
 * motion, and on exam and practice screens (`data-motion-tier="focus"`), they do nothing.
 */
export function PointerEffects() {
  useEffect(() => {
    let tiltedCard: HTMLElement | null = null;
    let frame = 0;
    let lastPointer: PointerEvent | null = null;

    function resetTilt() {
      if (!tiltedCard) return;
      tiltedCard.style.removeProperty("--tilt-x");
      tiltedCard.style.removeProperty("--tilt-y");
      tiltedCard.removeAttribute("data-tilting");
      tiltedCard = null;
    }

    function applyTilt() {
      frame = 0;
      const event = lastPointer;
      if (!event || !(event.target instanceof Element)) return;
      const card = event.target.closest<HTMLElement>('[data-motion-tier="public"] .card-lift');
      if (card !== tiltedCard) resetTilt();
      if (!card) return;
      const box = card.getBoundingClientRect();
      if (box.width === 0 || box.height === 0) return;
      const across = (event.clientX - box.left) / box.width - 0.5;
      const down = (event.clientY - box.top) / box.height - 0.5;
      card.style.setProperty("--tilt-x", `${(-down * 2 * maximumTilt).toFixed(2)}deg`);
      card.style.setProperty("--tilt-y", `${(across * 2 * maximumTilt).toFixed(2)}deg`);
      card.setAttribute("data-tilting", "");
      tiltedCard = card;
    }

    function onPointerMove(event: PointerEvent) {
      if (event.pointerType !== "mouse" || prefersReducedMotion()) return;
      lastPointer = event;
      if (frame === 0) frame = window.requestAnimationFrame(applyTilt);
    }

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

    document.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerdown", onPointerDown, { passive: true });
    document.documentElement.addEventListener("pointerleave", resetTilt);
    return () => {
      window.cancelAnimationFrame(frame);
      resetTilt();
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerdown", onPointerDown);
      document.documentElement.removeEventListener("pointerleave", resetTilt);
    };
  }, []);
  return null;
}
