// @vitest-environment jsdom
import "@/test-support/dom";

import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { reducedMotionQuery } from "@/lib/reduced-motion";
import { installMatchMedia } from "@/test-support/match-media";

import { DemoCountdown } from "./StudyLoopDemos";

let media: ReturnType<typeof installMatchMedia> | undefined;

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  cleanup();
  media?.uninstall();
  media = undefined;
  vi.useRealTimers();
});

function shownTime(): string {
  return document.querySelector("time")?.textContent ?? "";
}

describe("DemoCountdown", () => {
  it("does not run, and offers no control, with reduced motion", () => {
    media = installMatchMedia({ [reducedMotionQuery]: true });
    render(<DemoCountdown />);
    expect(shownTime()).toBe("1:12:40");
    expect(screen.queryByRole("button")).toBeNull();
    act(() => { vi.advanceTimersByTime(3000); });
    expect(shownTime()).toBe("1:12:40");
  });

  it("runs the real countdown when motion is welcome and can be stopped and restarted where it was", async () => {
    media = installMatchMedia({ [reducedMotionQuery]: false });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<DemoCountdown />);

    act(() => { vi.advanceTimersByTime(2000); });
    expect(shownTime()).toBe("1:12:38");

    await user.click(screen.getByRole("button", { name: "Спри часовника" }));
    const stoppedAt = shownTime();
    act(() => { vi.advanceTimersByTime(5000); });
    expect(shownTime()).toBe(stoppedAt);

    await user.click(screen.getByRole("button", { name: "Пусни часовника" }));
    expect(shownTime()).toBe(stoppedAt);
    act(() => { vi.advanceTimersByTime(1000); });
    expect(shownTime()).not.toBe(stoppedAt);
  });

  it("stops when the student turns on reduced motion", () => {
    media = installMatchMedia({ [reducedMotionQuery]: false });
    render(<DemoCountdown />);
    act(() => { media?.setMatches(reducedMotionQuery, true); });
    expect(screen.queryByRole("button")).toBeNull();
    const shown = shownTime();
    act(() => { vi.advanceTimersByTime(3000); });
    expect(shownTime()).toBe(shown);
  });
});
