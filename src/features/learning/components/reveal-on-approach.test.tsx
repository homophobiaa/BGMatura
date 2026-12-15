// @vitest-environment jsdom
import "@/test-support/dom";

import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { reducedMotionQuery } from "@/lib/reduced-motion";
import { installMatchMedia } from "@/test-support/match-media";

import { RevealOnApproach } from "./reveal-on-approach";

type Callback = (entries: Pick<IntersectionObserverEntry, "isIntersecting" | "target">[]) => void;
let observerCallback: Callback | undefined;
let media: ReturnType<typeof installMatchMedia> | undefined;

class FakeIntersectionObserver {
  constructor(callback: Callback) { observerCallback = callback; }
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}

/** jsdom has no layout: place elements by their data-top attribute instead. */
function placeElements() {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    return { top: Number(this.getAttribute("data-top") ?? 0) } as DOMRect;
  });
}

function Page() {
  return <div id="body">
    <h2 id="above" data-top="100">Видимо</h2>
    <h2 id="below" data-top="5000">По-надолу</h2>
    <p><span id="label" className="reading-highlight" data-top="6000">Пример</span></p>
    <RevealOnApproach containerId="body" />
  </div>;
}

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
  placeElements();
});

afterEach(() => {
  cleanup();
  media?.uninstall();
  media = undefined;
  observerCallback = undefined;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("RevealOnApproach", () => {
  it("holds back only what starts below the fold and reveals it once on entry", () => {
    media = installMatchMedia({ [reducedMotionQuery]: false });
    const { container } = render(<Page />);
    const below = container.querySelector("#below");
    expect(container.querySelector("#above")?.hasAttribute("data-reading-pending")).toBe(false);
    expect(below?.hasAttribute("data-reading-pending")).toBe(true);
    expect(container.querySelector("#label")?.hasAttribute("data-reading-pending")).toBe(true);
    if (!below) throw new Error("missing heading");
    observerCallback?.([{ isIntersecting: true, target: below }]);
    expect(below.hasAttribute("data-reading-pending")).toBe(false);
  });

  it("shows everything at once after a jump to an anchor", () => {
    media = installMatchMedia({ [reducedMotionQuery]: false });
    const { container } = render(<Page />);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    expect(container.querySelectorAll("[data-reading-pending]")).toHaveLength(0);
    expect(container.querySelector("#body")?.hasAttribute("data-reading-settled")).toBe(true);
  });

  it("changes nothing with reduced motion", () => {
    media = installMatchMedia({ [reducedMotionQuery]: true });
    const { container } = render(<Page />);
    expect(container.querySelectorAll("[data-reading-pending]")).toHaveLength(0);
  });
});
