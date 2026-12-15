// @vitest-environment jsdom

import { readFileSync } from "node:fs";
import { join } from "node:path";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { HomeSequence } from "./HomeSequence";

// Server rendering, as the student receives it before (or without) JavaScript.
const markup = renderToStaticMarkup(createElement(HomeSequence));
const document = new DOMParser().parseFromString(markup, "text/html");

function stylesheet(name: string): string {
  // Line endings depend on the checkout (Git on Windows may write CRLF).
  return readFileSync(join(import.meta.dirname, name), "utf8")
    .replaceAll("\r\n", "\n")
    .replace(/\/\*[\s\S]*?\*\//g, "");
}

function textOf(selector: string, root: ParentNode = document): string[] {
  return Array.from(root.querySelectorAll(selector), (element) => element.textContent?.trim() ?? "");
}

const stepIds = ["stapka-uchi", "stapka-testove", "stapka-obratna-vrazka", "stapka-probna-matura", "stapka-pregled"];
const stepLabels = ["Учи", "Тестове", "Обратна връзка", "Пробна матура", "Преглед"];

describe("HomeSequence content", () => {
  it("keeps the title, the storyboard, and the closing call to action in reading order", () => {
    expect(textOf("h1")).toEqual(["Учи с разбиране. Подготви се спокойно."]);
    expect(textOf("h1, h2")).toEqual([
      "Учи с разбиране. Подготви се спокойно.",
      "Твоята подготовка, стъпка по стъпка",
      "Един въпрос, целият път",
      "Започни безплатно, без регистрация.",
    ]);
    const lastLink = Array.from(document.querySelectorAll("a")).at(-1);
    expect(lastLink?.getAttribute("href")).toBe("/uchi");
    expect(lastLink?.textContent).toBe("Избери какво да учиш ");
  });

  it("tells the reader there is more below and links to the storyboard", () => {
    const cue = Array.from(document.querySelectorAll("a")).find((link) => link.textContent?.startsWith("Превърти надолу"));
    expect(cue?.getAttribute("href")).toBe("#kak-raboti");
    expect(document.getElementById("kak-raboti")).not.toBeNull();
  });

  it("states free access without registration", () => {
    expect(document.body.textContent).toContain("Започни безплатно, без регистрация.");
  });

  it("keeps the book drawing decorative: hidden from assistive technology and without text", () => {
    const drawing = document.querySelector("#home-title")?.closest("section")?.querySelector('[aria-hidden="true"]:not(svg)');
    expect(drawing).not.toBeNull();
    expect(drawing?.textContent).toBe("");
  });
});

describe("Study-loop storyboard", () => {
  const steps = Array.from(document.querySelectorAll("#kak-raboti > ol > li"));

  it("shows the five steps of the loop in order, each with a caption", () => {
    expect(steps.map((step) => step.id)).toEqual(stepIds);
    for (const [index, step] of steps.entries()) {
      expect(step.textContent).toContain(`Стъпка ${index + 1} от 5 · ${stepLabels[index]}`);
      expect(step.querySelector("h3")?.textContent).toBeTruthy();
    }
  });

  it("reaches every step by an anchor from the title scene and from the step navigation", () => {
    for (const label of ["Твоята подготовка, стъпка по стъпка", "Стъпки"]) {
      const heading = Array.from(document.querySelectorAll("h2, h3")).find((element) => element.textContent === label);
      const navigation = document.querySelector(`nav[aria-labelledby="${heading?.id}"]`);
      const anchors = Array.from(navigation?.querySelectorAll("a") ?? []);
      expect(anchors.map((anchor) => anchor.getAttribute("href")), label).toEqual(stepIds.map((id) => `#${id}`));
      // The step navigation shows a number before each label; the number is hidden from screen readers.
      expect(anchors.map((anchor) => anchor.textContent?.replace(/^\d/, "")), label).toEqual(stepLabels);
    }
  });

  it("moves between neighbouring steps with back and next controls", () => {
    for (const [index, step] of steps.entries()) {
      const controls = Array.from(step.querySelectorAll('a[href^="#stapka-"]'), (link) => [link.getAttribute("aria-label"), link.getAttribute("href")]);
      const expected: string[][] = [];
      if (index > 0) expected.push([`Назад: ${stepLabels[index - 1]}`, `#${stepIds[index - 1]}`]);
      if (index < stepIds.length - 1) expected.push([`Напред: ${stepLabels[index + 1]}`, `#${stepIds[index + 1]}`]);
      expect(controls).toEqual(expected);
    }
  });

  it("uses the real components: the answer before and after feedback, the countdown, the navigator, and self-review", () => {
    const [, practice, feedback, exam, review] = steps;
    expect(practice?.querySelectorAll('input[type="radio"]')).toHaveLength(4);
    expect(practice?.textContent).not.toContain("Вярно");
    expect(feedback?.textContent).toContain("Твоят отговор");
    expect(feedback?.textContent).toContain("Вярно");
    expect(exam?.textContent).toContain("Оставащо време");
    expect(exam?.querySelector('nav[aria-label="Навигация по въпросите"]')).not.toBeNull();
    expect(review?.textContent).toContain("За самооценка");
    expect(review?.textContent).toContain("Насоки за самооценка");
  });

  it("labels every demo card as an example and keeps the demo controls out of reach of focus", () => {
    for (const step of steps) {
      expect(textOf("p", step)).toContain("ДемоПример, не е изпитен материал");
    }
    const controls = document.querySelectorAll('#kak-raboti input, #kak-raboti nav[aria-label="Навигация по въпросите"] button');
    expect(controls.length).toBeGreaterThan(0);
    for (const control of controls) expect(control.closest("[inert]"), control.outerHTML).not.toBeNull();
  });

  it("does not run the demo clock before the reduced-motion preference is known", () => {
    const exam = steps[3];
    expect(exam?.querySelector('[role="timer"]')).toBeNull();
    expect(exam?.querySelector("time")?.textContent).toBe("1:12:40");
  });
});

describe.each([
  ["home.module.css", "34rem"],
  ["storyboard.module.css", "42rem"],
])("%s motion guard", (name, minimumHeight) => {
  const css = stylesheet(name);
  const guard = `@media (prefers-reduced-motion: no-preference) and (min-height: ${minimumHeight}) {\n  @supports (animation-timeline: view()) {`;
  const guardStart = css.indexOf(guard);
  const guardEnd = css.indexOf("\n}\n", guardStart);

  it("pins and animates only inside the reduced-motion and support guard", () => {
    expect(guardStart).toBeGreaterThan(-1);
    const outside = css.slice(0, guardStart) + css.slice(guardEnd);
    for (const property of ["position: sticky", "view-timeline", "animation-timeline", "animation:", "animation-name"]) {
      expect(outside, property).not.toContain(property);
    }
  });

  it("animates only compositor-friendly properties", () => {
    const keyframes = css.slice(guardEnd).match(/@keyframes [\w-]+ \{[\s\S]*?\n\}/g) ?? [];
    expect(keyframes.length).toBeGreaterThan(0);
    // content-visibility and pointer-events are discrete switches, not values that change every frame.
    const allowed = new Set(["opacity", "translate", "scale", "rotate", "transform", "clip-path", "content-visibility", "pointer-events", "animation-timing-function"]);
    for (const block of keyframes) {
      for (const [, property] of block.matchAll(/([a-z-]+):/g)) expect(allowed, `${block.split(" {")[0]}: ${property}`).toContain(property);
    }
  });

  it("holds the stage against the scroll with linear timing only", () => {
    const stageRule = css.slice(guardStart).match(/\n {4}\.stage \{[\s\S]*?\n {4}\}/)?.[0] ?? "";
    expect(stageRule).toContain("animation-name: hold-in, hold-out;");
    expect(stageRule).toContain("animation-timing-function: linear, linear;");
  });
});
