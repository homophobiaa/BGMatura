// @vitest-environment jsdom

import { readFileSync } from "node:fs";
import { join } from "node:path";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { HomePage } from "./HomePage";

// Server rendering, as the student receives it before (or without) JavaScript.
const markup = renderToStaticMarkup(createElement(HomePage));
const document = new DOMParser().parseFromString(markup, "text/html");

function textOf(selector: string): string[] {
  return Array.from(document.querySelectorAll(selector), (element) => element.textContent?.trim() ?? "");
}

function hrefOf(name: string): string | null | undefined {
  return Array.from(document.querySelectorAll("a")).find((link) => link.textContent?.trim() === name)?.getAttribute("href");
}

function stylesheet(name: string): string {
  // Line endings depend on the checkout (Git on Windows may write CRLF).
  return readFileSync(join(import.meta.dirname, name), "utf8")
    .replaceAll("\r\n", "\n")
    .replace(/\/\*[\s\S]*?\*\//g, "");
}

describe("HomePage content", () => {
  it("keeps the title, the sections, and the closing call to action in reading order", () => {
    expect(textOf("h1")).toEqual(["Учи с разбиране. Подготви се спокойно."]);
    expect(textOf("h2")).toEqual([
      "Откъде да започнеш",
      "Всичко за матурата на едно място",
      "Четири стъпки до спокойна матура",
      "Започни безплатно, без регистрация.",
    ]);
    const lastLink = Array.from(document.querySelectorAll("a")).at(-1);
    expect(lastLink?.getAttribute("href")).toBe("/matura");
  });

  it("leads to every part of the product", () => {
    expect(hrefOf("Избери какво да учиш")).toBe("/uchi");
    for (const [title, href] of [["Литература", "/literatura"], ["Български език", "/balgarski-ezik"], ["Тестове", "/testove"], ["Пробна матура", "/matura"]]) {
      const card = Array.from(document.querySelectorAll("a")).find((link) => link.querySelector(".font-serif")?.textContent === title);
      expect(card?.getAttribute("href"), title).toBe(href);
    }
  });

  it("keeps the how-it-works anchor other pages link to", () => {
    expect(document.getElementById("kak-raboti")?.querySelectorAll("ol > li")).toHaveLength(4);
  });

  it("states free access without registration", () => {
    expect(document.body.textContent).toContain("Започни безплатно, без регистрация.");
  });

  it("labels every preview as a demo and keeps the pictured answer controls out of reach", () => {
    expect(textOf("p").filter((text) => text.startsWith("ДемоПример, не е изпитен материал"))).toHaveLength(4);
    for (const radio of document.querySelectorAll('input[type="radio"]')) {
      expect(radio.closest("[inert]"), "demo radio buttons sit inside an inert frame").not.toBeNull();
    }
  });

  it("keeps the hero composition decorative: hidden from assistive technology and without controls", () => {
    const art = document.querySelector("#home-title")?.closest("section")?.querySelector(':scope > [aria-hidden="true"]');
    expect(art).not.toBeNull();
    expect(art?.querySelectorAll("a, button, input")).toHaveLength(0);
  });
});

describe("HomePage motion", () => {
  const css = stylesheet("home.module.css");

  it("animates only inside the reduced-motion guard", () => {
    const guardStart = css.indexOf("@media (prefers-reduced-motion: no-preference)");
    expect(guardStart).toBeGreaterThan(-1);
    const outside = css.slice(0, guardStart);
    for (const property of ["animation:", "animation-timeline", "animation-name"]) expect(outside, property).not.toContain(property);
  });

  it("never animates the main heading", () => {
    expect(css).not.toMatch(/\.heroTitle[^{]*\{[^}]*animation/);
    expect(css).not.toMatch(/\.titleLine[^{]*\{[^}]*animation/);
  });
});
