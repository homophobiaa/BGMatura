// @vitest-environment jsdom
import "@/test-support/dom";

import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LearningHub } from "./LearningHub";

vi.mock("next/navigation", () => ({ usePathname: () => "/uchi" }));
beforeEach(() => vi.stubGlobal("IntersectionObserver", class { observe() { /* never on screen here */ } disconnect() { /* nothing to stop */ } }));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("LearningHub", () => {
  it("offers works, lessons, and what to do after them", () => {
    render(<LearningHub works={[{ slug: "pod-igoto", title: "Под игото", author: "Иван Вазов", scene: "pod-igoto" }]} lessons={[{ slug: "pravopis", title: "Правопис" }]} />);
    expect(screen.getByRole("heading", { level: 1, name: "Учи" })).toBeDefined();

    const linksIn = (area: string) => within(screen.getByRole("region", { name: area })).getAllByRole("link").map((link) => link.getAttribute("href"));
    expect(linksIn("Литература")).toEqual(["/literatura", "/literatura/pod-igoto", "/literatura", "/avtori", "/avtori?izgled=hronologiya"]);
    expect(linksIn("Български език")).toEqual(["/balgarski-ezik", "/balgarski-ezik/pravopis", "/balgarski-ezik"]);
    expect(linksIn("Провери се")).toEqual(["/testove", "/testove", "/matura"]);
  });

  it("says honestly when an area has nothing published yet", () => {
    render(<LearningHub works={[]} lessons={[]} />);
    expect(screen.getByText("Подготвяме проверени материали по литература.")).toBeDefined();
    expect(screen.getByText("Подготвяме проверени уроци по български език.")).toBeDefined();
  });
});
