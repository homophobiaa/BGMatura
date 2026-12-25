"use client";

import { useEffect, useRef } from "react";

import { prefersReducedMotion } from "@/lib/reduced-motion";
import { cn } from "@/lib/utils";

import type { Playing } from "../motion/player";
import { isWideScene, sceneFile, type SceneName, type WideSceneName } from "../scene-names";

/**
 * A work's picture, or the landscape of a page. The page arrives with a plain image, so it is complete without JavaScript, with reduced motion
 * and when a request fails. Near the screen the same drawing is put on top in the same pose, and starts to move.
 * Decorative: hidden from screen readers, and never the only place where a fact appears.
 */
export function WorkScene({ name, className, awake = true }: {
  name: SceneName | WideSceneName;
  className?: string;
  /** False keeps the living scene at rest, for a page where nothing should move while a student reads. */
  awake?: boolean;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const playing = useRef<Playing | null>(null);
  const wanted = useRef(awake);

  useEffect(() => {
    wanted.current = awake;
    playing.current?.setAwake(awake);
  }, [awake]);

  useEffect(() => {
    const target = stage.current;
    if (!target || prefersReducedMotion()) return;
    const request = new AbortController();

    async function bringToLife(place: HTMLDivElement) {
      const [{ playScene, prepareScene }, response] = await Promise.all([import("../motion/player"), fetch(sceneFile(name), { signal: request.signal })]);
      if (!response.ok) return;
      const drawing = new DOMParser().parseFromString(await response.text(), "image/svg+xml").documentElement;
      if (request.signal.aborted || drawing.nodeName !== "svg") return;
      const svg = document.importNode(drawing, true);
      svg.setAttribute("class", "absolute inset-0 size-full");
      const scene = await prepareScene(svg, request.signal);
      if (request.signal.aborted) return;
      place.replaceChildren(svg);
      playing.current = playScene(svg, scene, wanted.current);
      if (image.current) image.current.style.visibility = "hidden";
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      // Without the moving copy the still picture simply stays.
      bringToLife(target).catch(() => undefined);
    }, { rootMargin: "120px" });
    observer.observe(target);

    const still = image.current;
    return () => {
      observer.disconnect();
      request.abort();
      playing.current?.stop();
      playing.current = null;
      target.replaceChildren();
      if (still) still.style.visibility = "";
    };
  }, [name]);

  return <div aria-hidden="true" data-scene={name} className={cn("relative isolate overflow-hidden", className)}>
    {/* eslint-disable-next-line @next/next/no-img-element -- a small SVG file: there is nothing for the image optimiser to do */}
    <img ref={image} src={sceneFile(name)} alt="" width={isWideScene(name) ? 1440 : 300} height={name === "wide-practice" ? 250 : 430} loading="lazy" decoding="async"
      className={cn("absolute inset-0 size-full object-cover", isWideScene(name) && "object-right-bottom")} />
    <div ref={stage} className="absolute inset-0" />
  </div>;
}
