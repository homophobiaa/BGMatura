import { JSDOM } from "jsdom";

import { sceneSvg } from "./drawing/scenes.ts";
import { createScene } from "./motion/movers.ts";

const shortNumbers = (text: string): string => text.replaceAll(/-?\d+\.\d{2,}/gu, (number) => String(Number(Number(number).toFixed(1))));

/**
 * The file a visitor sees first: the drawing with everything where its movement begins, so that starting the
 * movement changes nothing on screen. Used by `npm run scenes:draw` and by the test that keeps the files current.
 */
export function stillScene(name: string): string {
  const { window } = new JSDOM(sceneSvg(name), { contentType: "image/svg+xml" });
  const svg = window.document.documentElement;
  const scene = createScene(svg);
  while (!scene.prepare());
  for (const element of svg.querySelectorAll("[data-move]")) {
    for (const moved of [element, ...element.querySelectorAll("*")]) {
      for (const attribute of ["d", "transform"]) {
        const value = moved.getAttribute(attribute);
        if (value) moved.setAttribute(attribute, shortNumbers(value));
      }
    }
  }
  return `${svg.outerHTML}\n`;
}
