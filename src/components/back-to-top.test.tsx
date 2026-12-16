// @vitest-environment jsdom
import "@/test-support/dom";

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { BackToTop } from "./back-to-top";

function scrollTo(position: number) {
  Object.defineProperty(window, "scrollY", { configurable: true, value: position });
  act(() => {
    window.dispatchEvent(new Event("scroll"));
    vi.runAllTimers();
  });
}

afterEach(() => { cleanup(); vi.useRealTimers(); });

describe("BackToTop", () => {
  it("stays hidden and unfocusable near the top, and appears after one screen", () => {
    vi.useFakeTimers();
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => setTimeout(() => callback(0), 0));
    scrollTo(0);
    render(<BackToTop />);
    const button = screen.getByRole("button", { name: "Към началото на страницата", hidden: true });
    expect(button.hasAttribute("data-visible")).toBe(false);
    expect(button.hasAttribute("inert")).toBe(true);

    scrollTo(window.innerHeight + 10);
    expect(button.hasAttribute("data-visible")).toBe(true);
    expect(button.hasAttribute("inert")).toBe(false);
    vi.unstubAllGlobals();
  });

  it("scrolls to the top and moves focus to the page heading", () => {
    Object.defineProperty(window, "scrollY", { configurable: true, value: 5000 });
    const scroll = vi.fn();
    vi.stubGlobal("scrollTo", scroll);
    render(<><h1 id="page-title" tabIndex={-1}>Заглавие</h1><BackToTop headingId="page-title" /></>);
    fireEvent.click(screen.getByRole("button", { name: "Към началото на страницата", hidden: true }));
    expect(scroll).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }));
    expect(document.activeElement?.id).toBe("page-title");
    vi.unstubAllGlobals();
  });
});
