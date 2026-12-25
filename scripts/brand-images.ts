/**
 * Draws the image files that cannot be SVG from the logo (src/app/icon.svg) and the name (src/lib/brand.ts):
 * the phone icons and the picture shown when a link is shared. Run it after changing either: npm run brand:images
 * The share image needs the Playwright browser and, for the heading font, an internet connection.
 * PLAYWRIGHT_CHANNEL=chrome uses the installed Chrome instead of the Playwright browser.
 */
import { readFile, writeFile } from "node:fs/promises";

import { chromium } from "@playwright/test";
import sharp from "sharp";

import { brandName } from "../src/lib/brand.ts";

const mark = await readFile("src/app/icon.svg", "utf8");

/** Phones crop icons to their own shape, so the mark sits on a full square with room around it. */
async function phoneIcon(size: number, file: string) {
  const inner = Math.round(size * 0.66);
  const drawing = await sharp(Buffer.from(mark), { density: 600 }).resize(inner, inner).toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: "#fffdf9" } })
    .composite([{ input: drawing }]).flatten({ background: "#fffdf9" }).png({ compressionLevel: 9 }).toFile(file);
}

await Promise.all([phoneIcon(180, "src/app/apple-icon.png"), phoneIcon(192, "public/icon-192.png"), phoneIcon(512, "public/icon-512.png")]);

const browser = await chromium.launch(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {});
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(`<!DOCTYPE html><html lang="bg"><meta charset="utf-8">
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Alegreya:wght@800&family=Sofia+Sans:wght@500&display=block">
    <style>body{margin:0;width:1200px;height:630px;overflow:hidden;position:relative;background:linear-gradient(#fbd3a6,#f7b59b);color:#17302f}
      svg{position:absolute;inset:0}div{position:absolute;left:84px;top:96px}h1{font:800 124px/1 Alegreya,serif;letter-spacing:-.02em;margin:0 0 26px}p{font:500 38px/1.35 "Sofia Sans",sans-serif;margin:0;width:560px}</style>
    <svg viewBox="0 0 1200 630"><circle cx="900" cy="300" r="118" fill="#fff4d8"/><path d="M0 440C260 330 560 360 900 500C1000 420 1110 380 1200 372V630H0Z" fill="#8d6f86"/><path d="M0 500C280 400 620 420 900 550C990 480 1100 440 1200 432V630H0Z" fill="#123b3b"/><path d="M0 566C300 478 640 494 900 604C990 546 1100 512 1200 506V630H0Z" fill="#b3304c"/></svg>
    <div><h1>${brandName}</h1><p>Литература, български език и пробна матура</p></div></html>`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await writeFile("src/app/opengraph-image.png", await sharp(await page.screenshot()).png({ palette: true, compressionLevel: 9 }).toBuffer());
} finally {
  await browser.close();
}
