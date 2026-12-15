// @vitest-environment jsdom
import "@/test-support/dom";

import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ReadingProgress } from "./reading-progress";

const chapters = [{ id: "razdel-0", title: "Правило" }, { id: "razdel-3", title: "Изключения" }];

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => { callback(0); return 1; });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function renderArticle(headingTops: Record<string, number>) {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    return { top: headingTops[this.id] ?? 0 } as DOMRect;
  });
  return render(<article id="article">
    <ReadingProgress articleId="article" chapters={chapters} />
    <h2 id="razdel-0">Правило</h2>
    <h2 id="razdel-3">Изключения</h2>
  </article>);
}

describe("ReadingProgress", () => {
  it("links every chapter in reading order", () => {
    renderArticle({ "razdel-0": 900, "razdel-3": 1800 });
    const contents = screen.getByRole("navigation", { name: "Съдържание" });
    const links = [...contents.querySelectorAll("a")];
    expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([["Правило", "#razdel-0"], ["Изключения", "#razdel-3"]]);
    expect(contents.querySelector("[aria-current]")).toBeNull();
  });

  it("marks the chapter whose heading the reader has passed", () => {
    const tops = { "razdel-0": -200, "razdel-3": 1800 };
    renderArticle(tops);
    expect(screen.getByRole("link", { name: "Правило" })).toHaveProperty("ariaCurrent", "location");
    tops["razdel-3"] = 50;
    act(() => { window.dispatchEvent(new Event("scroll")); });
    expect(screen.getByRole("link", { name: "Изключения" }).getAttribute("aria-current")).toBe("location");
    expect(screen.getByRole("link", { name: "Правило" }).getAttribute("aria-current")).toBeNull();
  });

  it("omits the table of contents for a single chapter", () => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({ top: 0 } as DOMRect);
    render(<article id="article"><ReadingProgress articleId="article" chapters={chapters.slice(0, 1)} /></article>);
    expect(screen.queryByRole("navigation")).toBeNull();
  });
});
