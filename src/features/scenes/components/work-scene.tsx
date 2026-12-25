"use client";

import { useEffect, useRef } from "react";

import { prefersReducedMotion } from "@/lib/reduced-motion";
import { cn } from "@/lib/utils";

import { sceneFile, type SceneName } from "../scene-names";

/**
 * A work's picture. The page arrives with a plain image, so it is complete without JavaScript, with reduced motion
 * and when a request fails. Near the screen the same drawing is put on top in the same pose, and starts to move.
 * Decorative: hidden from screen readers, and never the only place where a fact appears.
 */
export function WorkScene({ name, className }: { name: SceneName; className?: string }) {
  const stage = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const target = stage.current;
    if (!target || prefersReducedMotion()) return;
    const request = new AbortController();
    let stop: (() => void) | undefined;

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
      stop = playScene(svg, scene);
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
      stop?.();
      target.replaceChildren();
      if (still) still.style.visibility = "";
    };
  }, [name]);

  return <div aria-hidden="true" data-scene={name} className={cn("relative isolate overflow-hidden", className)}>
    {/* eslint-disable-next-line @next/next/no-img-element -- a small SVG file: there is nothing for the image optimiser to do */}
    <img ref={image} src={sceneFile(name)} alt="" width={300} height={430} loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />
    <div ref={stage} className="absolute inset-0" />
  </div>;
}
