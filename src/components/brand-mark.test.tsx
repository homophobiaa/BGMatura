import { readFileSync } from "node:fs";

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { BrandMark } from "./brand-mark";

const shapes = (svg: string) => [...svg.matchAll(/ (?:d|fill|cx|cy|r)="[^"]+"/gu)].map(([attribute]) => attribute);

describe("BrandMark", () => {
  it("is the same drawing as the favicon", () => {
    expect(shapes(renderToStaticMarkup(<BrandMark />))).toEqual(shapes(readFileSync("src/app/icon.svg", "utf8")));
  });
});
