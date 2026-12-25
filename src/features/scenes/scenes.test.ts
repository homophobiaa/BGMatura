import { readFileSync, readdirSync } from "node:fs";
import { gzipSync } from "node:zlib";

import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";

import { sceneNames, sceneSvg } from "./drawing/scenes.ts";
import { createScene, movers } from "./motion/movers.ts";
import { allSceneNames, panoramaOf, sceneForAuthor, sceneForWork, wideSceneNames } from "./scene-names";
import { stillScene } from "./still-scene.ts";

const folder = "public/scenes";
const everyName = [...allSceneNames, ...wideSceneNames, ...allSceneNames.map(panoramaOf)];

describe("the drawings", () => {
  it("are the same list the pages choose from", () => {
    expect([...sceneNames].sort()).toEqual([...everyName].sort());
    expect(readdirSync(folder).sort()).toEqual(everyName.map((name) => `${name}.svg`).sort());
  });

  it.each(everyName)("%s: the published file is current, small, safe and moves", (name) => {
    const file = readFileSync(`${folder}/${name}.svg`, "utf8").replaceAll("\r\n", "\n");
    expect(file, "run `npm run scenes:draw`").toBe(stillScene(name));
    expect(gzipSync(file).length).toBeLessThan(16_000);
    // It is put into the page, so it may hold shapes only.
    expect(file).not.toMatch(/<script|<foreignObject|<style|\son\w+=|href="(?!#)|undefined|NaN|§/iu);

    const svg = new JSDOM(sceneSvg(name), { contentType: "image/svg+xml" }).window.document.documentElement;
    const moving = [...svg.querySelectorAll("[data-move]")];
    expect(moving.length).toBeGreaterThan(0);
    for (const element of moving) expect(Object.keys(movers)).toContain(element.getAttribute("data-move"));
    const ids = [...svg.querySelectorAll("[id]")].map((element) => element.id);
    for (const id of ids) expect(id.startsWith(`${name}-`)).toBe(true);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(everyName)("%s: starts moving from exactly the still picture, and stays valid", (name) => {
    const file = readFileSync(`${folder}/${name}.svg`, "utf8");
    const svg = new JSDOM(file, { contentType: "image/svg+xml" }).window.document.documentElement;
    const numbers = () => [...svg.querySelectorAll("[transform], [d]")].flatMap((element) =>
      `${element.getAttribute("transform") ?? ""} ${element.getAttribute("d") ?? ""}`.match(/-?\d+(?:\.\d+)?/gu) ?? []).map(Number);
    const still = numbers();
    const scene = createScene(svg);
    while (!scene.prepare());
    const started = numbers();
    expect(started.length).toBe(still.length);
    const jump = Math.max(0, ...started.map((value, index) => Math.abs(value - (still[index] ?? 0))));
    expect(jump).toBeLessThan(0.2);
    for (let step = 0; step < 30; step += 1) scene.advance(0.4);
    expect(svg.outerHTML).not.toMatch(/NaN|undefined|Infinity/u);
  });
});

describe("choosing a picture", () => {
  it("prefers the work's own scene, then its theme, then a general one that stays the same", () => {
    expect(sceneForWork("gradushka", "prirodata")).toBe("gradushka");
    expect(sceneForWork("nov-razkaz", "lyubovta")).toBe("theme-lyubovta");
    expect(sceneForWork("nov-razkaz", "unknown")).toMatch(/^theme-/u);
    expect(sceneForWork("nov-razkaz")).toBe(sceneForWork("nov-razkaz", null));
  });

  it("shows an author through a work with its own scene when there is one", () => {
    expect(sceneForAuthor("a", [{ slug: "x", scene: "theme-lyubovta" }, { slug: "vyara", scene: "vyara" }])).toBe("vyara");
    expect(sceneForAuthor("a", [{ slug: "x", scene: "theme-lyubovta" }])).toBe("theme-lyubovta");
    expect(sceneForAuthor("a", [])).toMatch(/^theme-/u);
  });
});
