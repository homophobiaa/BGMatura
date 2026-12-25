import { prefersReducedMotion, subscribeToReducedMotion } from "@/lib/reduced-motion";

import { createScene, type Scene } from "./movers.ts";
import { clamp, ease } from "./wind.ts";

/**
 * Plays every living scene on the page from one clock. A scene moves only while it is on screen, the page is
 * visible, motion is welcome and the visitor has not paused it (`data-ambient-motion` on <html>, set by
 * AmbientMotionToggle). A device that cannot keep up gets half the frames, then the still picture.
 */
interface PlayedScene {
  readonly advance: (seconds: number) => void;
  seen: boolean;
  /** Whether it should be moving. A scene that is told to rest slows down to a stop. */
  awake: boolean;
  /** 0 still, 1 full speed: scenes ease in and out of moving, never jump. */
  rate: number;
}

const scenes = new Set<PlayedScene>();
let frame = 0;
let last = 0;
let pending = 0;
let averageGap = 0.016;
let tooSlow = false;

const isMoving = (scene: PlayedScene) => scene.seen && (scene.awake || scene.rate > 0);
const paused = () => document.documentElement.dataset.ambientMotion === "paused";
const mayMove = () => !tooSlow && !document.hidden && !paused() && !prefersReducedMotion();
/** Slow movement needs no more than 60 pictures a second, or 30 on a phone. */
const frameSeconds = () => (window.matchMedia("(max-width: 900px), (pointer: coarse)").matches || averageGap > 0.024 ? 0.03 : 0.0145);

function play(now: number) {
  frame = 0;
  const gap = Math.min((now - last) / 1000, 0.1);
  last = now;
  averageGap = averageGap * 0.96 + gap * 0.04;
  pending += gap;
  if (averageGap > 0.06) {
    tooSlow = true;
    return;
  }
  if (pending >= frameSeconds()) {
    const seconds = pending;
    pending = 0;
    for (const scene of scenes) {
      if (!isMoving(scene)) continue;
      scene.rate = clamp(scene.rate + (scene.awake ? seconds : -seconds) * 0.8);
      scene.advance(seconds * ease(scene.rate));
    }
  }
  wake();
}

function wake() {
  if (frame !== 0 || !mayMove() || ![...scenes].some(isMoving)) return;
  if (performance.now() - last > 200) {
    last = performance.now();
    averageGap = 0.016;
    pending = 0;
  }
  frame = requestAnimationFrame(play);
}

let listening = false;
function listenOnce() {
  if (listening) return;
  listening = true;
  document.addEventListener("visibilitychange", wake);
  subscribeToReducedMotion(wake);
  new MutationObserver(wake).observe(document.documentElement, { attributes: true, attributeFilter: ["data-ambient-motion"] });
}

/** The longest the page may be kept busy at a time while a scene is prepared. */
const longestTaskMs = 6;

/** Prepares a drawing that is not on the page yet, letting the browser breathe between the pieces. */
export async function prepareScene(svg: Element, signal: AbortSignal): Promise<Scene> {
  const scene = createScene(svg);
  let started = performance.now();
  while (!signal.aborted && !scene.prepare()) {
    if (performance.now() - started < longestTaskMs) continue;
    await new Promise((resolve) => setTimeout(resolve));
    started = performance.now();
  }
  return scene;
}

export interface Playing {
  /** Moves the scene, or lets it slow down to a stop. */
  readonly setAwake: (awake: boolean) => void;
  /** Stops the scene for good and forgets it. */
  readonly stop: () => void;
}

/** Starts playing a prepared drawing. */
export function playScene(svg: Element, { advance }: Scene, awake = true): Playing {
  listenOnce();
  const scene: PlayedScene = { advance, seen: false, awake, rate: 0 };
  scenes.add(scene);
  const observer = new IntersectionObserver(([entry]) => {
    scene.seen = entry?.isIntersecting ?? false;
    wake();
  }, { rootMargin: "60px" });
  observer.observe(svg);
  return {
    setAwake(next) {
      scene.awake = next;
      wake();
    },
    stop() {
      observer.disconnect();
      scenes.delete(scene);
    },
  };
}
