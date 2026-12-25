// @vitest-environment jsdom
import "@/test-support/dom";

import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AboutProject } from "./AboutProject";

beforeEach(() => vi.stubGlobal("IntersectionObserver", class { observe() { /* never on screen here */ } disconnect() { /* nothing to stop */ } }));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("AboutProject", () => {
  it("names the project and states that it is independent", () => {
    render(<AboutProject />);
    expect(screen.getByRole("heading", { level: 1, name: "За BG Matura" })).toBeDefined();
    expect(screen.getByText("BG Matura е независим учебен проект и не е официална платформа на МОН.")).toBeDefined();
  });

  it("explains data handling and links to the privacy notice", () => {
    render(<AboutProject />);
    const privacy = screen.getByRole("region", { name: "Твоите данни" });
    expect(within(privacy).getByRole("link", { name: "Как пазим данните ти" }).getAttribute("href")).toBe("/poveritelnost");
  });
});
