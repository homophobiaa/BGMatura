"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";

/** Stored when the visitor pauses ambient motion, so every page stays still until they resume. */
export const ambientMotionStorageKey = "bgmatura:ambient-motion";
const pausedValue = "paused";

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    // Storage can be blocked (private modes, strict settings); the control then works for this page only.
    return null;
  }
}

function applyPaused(paused: boolean) {
  if (paused) document.documentElement.dataset.ambientMotion = pausedValue;
  else delete document.documentElement.dataset.ambientMotion;
}

/** Fired on this page when the choice changes; `storage` events carry changes from other tabs. */
const changeEvent = "bgmatura:ambient-motion-change";

function subscribe(onChange: () => void) {
  window.addEventListener(changeEvent, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(changeEvent, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function readPaused(): boolean {
  return storage()?.getItem(ambientMotionStorageKey) === pausedValue;
}

/**
 * The visible pause control that DESIGN.md 10.5 requires for motion that loops longer than five seconds:
 * here the hero drawings (src/app/hero-ambient.css, #268). Pausing sets `data-ambient-motion="paused"`
 * on <html>, which removes every ambient loop, and is remembered in localStorage across pages and
 * visits. With reduced motion nothing loops and the control is hidden.
 */
export function AmbientMotionToggle() {
  // The server renders "running"; the stored choice applies as soon as the page hydrates.
  const paused = useSyncExternalStore(subscribe, readPaused, () => false);

  useEffect(() => {
    applyPaused(paused);
  }, [paused]);

  function toggle() {
    if (paused) storage()?.removeItem(ambientMotionStorageKey);
    else storage()?.setItem(ambientMotionStorageKey, pausedValue);
    // Without storage the choice still applies to this page.
    applyPaused(!paused);
    window.dispatchEvent(new Event(changeEvent));
  }

  const label = paused ? "Пусни анимацията на рисунката" : "Спри анимацията на рисунката";
  return <button type="button" onClick={toggle} aria-label={label} title={label}
    className="hero-ambient-toggle inline-flex size-11 items-center justify-center rounded-pill border border-hairline bg-canvas/85 text-muted shadow-sm transition-colors hover:text-ink focus-visible:text-ink">
    {paused ? <Play aria-hidden="true" className="size-4" /> : <Pause aria-hidden="true" className="size-4" />}
  </button>;
}
