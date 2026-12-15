// @vitest-environment jsdom
import "@/test-support/dom";

import { readFileSync } from "node:fs";
import { join } from "node:path";

import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { AboutProject } from "./AboutProject";

afterEach(cleanup);

describe("AboutProject", () => {
  it("names the project and states that it is independent", () => {
    render(<AboutProject />);
    expect(screen.getByRole("heading", { level: 1, name: "За BG Matura" })).toBeDefined();
    expect(screen.getByText("BG Matura е независим учебен проект и не е официална платформа на МОН.")).toBeDefined();
  });

  it("lists the principles, each reachable from the index", () => {
    render(<AboutProject />);
    const index = screen.getByRole("navigation", { name: "Принципи" });
    const links = within(index).getAllByRole("link");
    expect(links).toHaveLength(4);
    for (const link of links) {
      const target = document.getElementById(link.getAttribute("href")?.slice(1) ?? "");
      expect(target?.querySelector("h3")?.textContent).toBe(link.textContent);
    }
  });

  it("explains data handling and links to the privacy notice", () => {
    render(<AboutProject />);
    const privacy = screen.getByRole("region", { name: "Твоите данни" });
    expect(within(privacy).getByRole("link", { name: "Как пазим данните ти" }).getAttribute("href")).toBe("/poveritelnost");
  });

  it("keeps the drawing and numerals decorative", () => {
    const { container } = render(<AboutProject />);
    for (const element of container.querySelectorAll('[aria-hidden="true"]:not(svg)')) {
      expect(element.textContent).toMatch(/^\d?$/);
    }
  });
});

describe("about.module.css", () => {
  const css = readFileSync(join(import.meta.dirname, "about.module.css"), "utf8").replaceAll("\r\n", "\n").replace(/\/\*[\s\S]*?\*\//g, "");
  const guardStart = css.indexOf("@media (prefers-reduced-motion: no-preference) {\n  @supports (animation-timeline: view()) {");

  it("animates only inside the reduced-motion and support guard", () => {
    expect(guardStart).toBeGreaterThan(-1);
    const guardEnd = css.indexOf("\n}\n", guardStart);
    const outside = css.slice(0, guardStart) + css.slice(guardEnd);
    for (const property of ["animation:", "animation-timeline", "animation-name"]) expect(outside, property).not.toContain(property);
  });
});
