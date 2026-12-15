// @vitest-environment jsdom
import "@/test-support/dom";

import { readFileSync } from "node:fs";
import { join } from "node:path";

import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { LearningHub } from "./LearningHub";

afterEach(cleanup);

const works = [{ href: "/literatura/pod-igoto", title: "Под игото", detail: "Иван Вазов" }];
const lessons = [{ href: "/balgarski-ezik/pravopis", title: "Правопис", detail: null }];

describe("LearningHub", () => {
  it("offers both study areas with published starting points and a link to everything", () => {
    render(<LearningHub works={works} lessons={lessons} totals={{ works: 1, lessons: 1 }} />);
    expect(screen.getByRole("heading", { level: 1, name: "Учи" })).toBeDefined();

    const literature = screen.getByRole("region", { name: "Литература" });
    expect(within(literature).getByRole("link", { name: "Литература" }).getAttribute("href")).toBe("/literatura");
    expect(within(literature).getByRole("link", { name: /Под игото/ }).getAttribute("href")).toBe("/literatura/pod-igoto");
    expect(within(literature).getByRole("link", { name: /Всички произведения/ }).getAttribute("href")).toBe("/literatura");
    expect(within(literature).getByRole("link", { name: /Всички автори/ }).getAttribute("href")).toBe("/avtori");

    const language = screen.getByRole("region", { name: "Български език" });
    expect(within(language).getByRole("link", { name: "Правопис" }).getAttribute("href")).toBe("/balgarski-ezik/pravopis");
    expect(within(language).getByRole("link", { name: /Всички теми/ }).getAttribute("href")).toBe("/balgarski-ezik");
  });

  it("says honestly when an area has nothing published yet", () => {
    render(<LearningHub works={[]} lessons={[]} totals={{ works: 0, lessons: 0 }} />);
    expect(screen.getByText("Подготвяме проверени материали по литература.")).toBeDefined();
    expect(screen.getByText("Подготвяме проверени уроци по български език.")).toBeDefined();
    expect(screen.queryByRole("heading", { name: "Започни с" })).toBeNull();
  });

  it("leads from studying into practice and the mock exam", () => {
    render(<LearningHub works={works} lessons={lessons} totals={{ works: 1, lessons: 1 }} />);
    const path = screen.getByRole("region", { name: "След урока" });
    expect(within(path).getAllByRole("listitem")).toHaveLength(3);
    expect(within(path).getByRole("link", { name: "Към тестовете" }).getAttribute("href")).toBe("/testove");
    expect(within(path).getByRole("link", { name: "Към пробната матура" }).getAttribute("href")).toBe("/matura");
    expect(within(path).getByRole("link", { name: /Виж как работи/ }).getAttribute("href")).toBe("/#kak-raboti");
  });
});

describe("learning-hub.module.css", () => {
  const css = readFileSync(join(import.meta.dirname, "learning-hub.module.css"), "utf8").replaceAll("\r\n", "\n").replace(/\/\*[\s\S]*?\*\//g, "");
  const guardStart = css.indexOf("@media (prefers-reduced-motion: no-preference) {\n  @supports (animation-timeline: view()) {");

  it("animates only inside the reduced-motion and support guard", () => {
    expect(guardStart).toBeGreaterThan(-1);
    const guardEnd = css.indexOf("\n}\n", guardStart);
    const outside = css.slice(0, guardStart) + css.slice(guardEnd);
    for (const property of ["animation:", "animation-timeline", "animation-name"]) expect(outside, property).not.toContain(property);
  });
});
