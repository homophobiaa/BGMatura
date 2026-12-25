/**
 * Records the moving pictures of the README from a running site into documentation/media/.
 *
 *   npm run build && npm start      (on the local database with the starter content, never the shared one)
 *   npm run readme:media            (or: npm run readme:media -- http://localhost:3010)
 *
 * The repository is public, so only a local site is accepted: its questions are the starter content.
 * PLAYWRIGHT_CHANNEL=chrome uses the installed Chrome instead of the Playwright browser.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { chromium, type Browser, type Page } from "@playwright/test";
import sharp, { type OverlayOptions } from "sharp";

const site = new URL(process.argv[2] ?? "http://localhost:3000");
if (!["localhost", "127.0.0.1"].includes(site.hostname)) throw new Error("Record a local site with the starter content only.");
const folder = "documentation/media";
const corner = 18;

interface Frame { readonly picture: Buffer; readonly milliseconds: number }

function roundedMask(width: number, height: number, radius: number): Buffer {
  return Buffer.from(`<svg width="${width}" height="${height}"><rect width="${width}" height="${height}" rx="${radius}"/></svg>`);
}

/** Writes an animated WebP that repeats for ever. The corners are cut round, so it fits light and dark GitHub. */
async function writeClip(name: string, frames: readonly Frame[], width: number) {
  const pictures = await Promise.all(frames.map(async ({ picture }) => {
    const resized = await sharp(picture).resize({ width }).png().toBuffer({ resolveWithObject: true });
    return sharp(resized.data).ensureAlpha()
      .composite([{ input: roundedMask(resized.info.width, resized.info.height, corner), blend: "dest-in" }]).png({ compressionLevel: 1 }).toBuffer();
  }));
  const file = await sharp(pictures, { join: { animated: true } })
    .webp({ quality: 78, alphaQuality: 90, effort: 5, loop: 0, delay: frames.map(({ milliseconds }) => milliseconds) }).toBuffer();
  await writeFile(join(folder, `${name}.webp`), file);
  console.log(`${name}.webp: ${frames.length} pictures, ${Math.round(file.byteLength / 1024)} KB`);
}

const step = 80;

/**
 * Living scenes run on the page's clock. Moving that clock by hand between two pictures gives an even movement on any
 * computer. The end is blended into the beginning, so the repeat does not show.
 */
async function recordScenes(page: Page, seconds: number, picture: () => Promise<Buffer>): Promise<Frame[]> {
  const blended = 10;
  const count = Math.round((seconds * 1000) / step);
  const pictures: Buffer[] = [];
  for (let index = 0; index < count + blended; index++) {
    await page.clock.runFor(step);
    pictures.push(await picture());
  }
  return Promise.all(pictures.slice(0, count).map(async (current, index) => {
    const ending = pictures[count + index];
    if (!ending) return { picture: current, milliseconds: step };
    const visible = await sharp(ending).ensureAlpha(1 - (index + 1) / (blended + 1)).png().toBuffer();
    return { picture: await sharp(current).composite([{ input: visible }]).png().toBuffer(), milliseconds: step };
  }));
}

async function openPage(browser: Browser, path: string, width: number, height: number, options: { handClock?: boolean; scale?: number } = {}): Promise<Page> {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: options.scale ?? 1, locale: "bg-BG" });
  if (options.handClock) await page.clock.install();
  await page.goto(new URL(path, site).href, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  return page;
}

/** The landscape of the home page, with the name of the project instead of its heading and controls. */
async function recordBanner(browser: Browser) {
  const page = await openPage(browser, "/", 1280, 680, { handClock: true });
  await page.addStyleTag({ content: "main button, main h1 ~ a, main h1 ~ div { visibility: hidden !important }" });
  const top = Math.ceil((await page.locator("body header").first().boundingBox())?.height ?? 0);
  await page.evaluate(() => { const heading = document.querySelector("h1"); if (heading) heading.textContent = "BG Matura"; });
  await page.clock.runFor(4000);
  await writeClip("banner", await recordScenes(page, 6, () => page.screenshot({ clip: { x: 0, y: top, width: 1280, height: 680 - top } })), 1200);
  await page.close();
}

const shownWorks = ["pod-igoto", "hadzhi-dimitar", "albena", "zhelezniyat-svetilnik", "noev-kovcheg", "bay-ganyo", "shibil", "po-zhitsata"];

/** Eight pictures from the catalog, moving together. */
async function recordWorks(browser: Browser) {
  const page = await openPage(browser, "/literatura", 1280, 4200, { handClock: true });
  const boxes = await Promise.all(shownWorks.map(async (slug) => {
    const box = await page.locator(`main [data-scene="${slug}"]`).first().boundingBox();
    if (!box) throw new Error(`The catalog does not show ${slug}.`);
    return { left: Math.round(box.x), top: Math.round(box.y), width: Math.round(box.width), height: Math.round(box.height) };
  }));
  // The pictures come to life one after another; every one of them has to move before the recording starts.
  for (let tries = 0; await page.locator(shownWorks.map((slug) => `main [data-scene="${slug}"] svg`).join(",")).count() < shownWorks.length; tries++) {
    if (tries > 100) throw new Error("The pictures of the works do not move.");
    await page.clock.runFor(100);
  }
  await page.clock.runFor(4000);
  const [cell] = boxes;
  if (!cell) return;
  const gap = 20, columns = 4;
  const picture = async () => {
    const shot = await page.screenshot();
    const cards: OverlayOptions[] = await Promise.all(boxes.map(async (box, index) => ({
      input: await sharp(shot).extract(box).resize(cell.width, cell.height).png().toBuffer(),
      left: gap + (index % columns) * (cell.width + gap), top: gap + Math.floor(index / columns) * (cell.height + gap),
    })));
    const width = gap + columns * (cell.width + gap), height = gap + Math.ceil(boxes.length / columns) * (cell.height + gap);
    return sharp({ create: { width, height, channels: 3, background: "#fffdf9" } }).composite(cards).png().toBuffer();
  };
  await writeClip("works", await recordScenes(page, 5, picture), 1000);
  await page.close();
}

/** Films what really happens on the page, at the speed it happens. */
async function film(page: Page, act: () => Promise<void>): Promise<Frame[]> {
  const session = await page.context().newCDPSession(page);
  const shots: { picture: Buffer; time: number }[] = [];
  session.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    shots.push({ picture: Buffer.from(data, "base64"), time: (metadata.timestamp ?? 0) * 1000 });
    session.send("Page.screencastFrameAck", { sessionId }).catch(() => undefined);
  });
  await session.send("Page.startScreencast", { format: "png", everyNthFrame: 1 });
  await act();
  await session.send("Page.stopScreencast");

  // About 16 pictures a second are enough, and each keeps its real length.
  const kept = shots.filter((shot, index) => index === 0 || Math.floor(shot.time / 62) !== Math.floor((shots[index - 1]?.time ?? 0) / 62));
  return kept.map((shot, index) => ({ picture: shot.picture, milliseconds: Math.max(20, Math.round((kept[index + 1]?.time ?? shot.time + 1200) - shot.time)) }));
}

/** Headless pages have no visible pointer, so a dot shows where the visitor taps. */
async function tap(page: Page, selector: ReturnType<Page["locator"]>) {
  const box = await selector.boundingBox();
  if (!box) throw new Error("There is nothing to tap.");
  await page.evaluate(({ x, y }) => {
    const dot = document.createElement("div");
    dot.style.cssText = `position:fixed;left:${x - 17}px;top:${y - 17}px;width:34px;height:34px;border-radius:50%;background:#17302f;opacity:.35;z-index:9999;pointer-events:none`;
    document.body.append(dot);
    dot.animate([{ transform: "scale(1.5)", opacity: 0 }, { transform: "scale(1)", opacity: 0.4 }, { transform: "scale(.75)", opacity: 0.5 }, { transform: "scale(1.2)", opacity: 0 }], { duration: 700, fill: "forwards" })
      .finished.then(() => { dot.remove(); }, () => undefined);
  }, { x: box.x + Math.min(box.width / 2, 90), y: box.y + box.height / 2 });
  await page.waitForTimeout(420);
  await selector.click();
}

async function recordOpening(browser: Browser) {
  const page = await openPage(browser, "/literatura", 1200, 700);
  const card = page.locator('main a[href="/literatura/pod-igoto"]').first();
  await card.evaluate((element) => { element.scrollIntoView({ block: "center" }); });
  await page.waitForTimeout(1800);
  await writeClip("open-a-work", await film(page, async () => {
    await page.waitForTimeout(1200);
    await tap(page, card);
    await page.waitForURL("**/literatura/pod-igoto");
    await page.waitForTimeout(3600);
  }), 960);
  await page.close();
}

/** Answers questions until one is right, and keeps that recording. */
async function recordPractice(browser: Browser) {
  for (let attempt = 0; attempt < 12; attempt++) {
    const page = await openPage(browser, "/testove", 1100, 760);
    await page.getByRole("button", { name: /^Започни/ }).first().click();
    await page.waitForURL("**/uprazhnenie/**");
    await page.waitForTimeout(1500);
    const options = page.locator('main input[type="radio"]');
    if (await options.count() === 4) {
      const label = page.locator("main label").nth(attempt % 4);
      const frames = await film(page, async () => {
        await page.waitForTimeout(900);
        await tap(page, label);
        await page.waitForTimeout(700);
        await tap(page, page.getByRole("button", { name: "Провери отговора" }));
        await page.waitForTimeout(3200);
      });
      if (await page.locator(".marked-right").count() > 0 && await page.locator(".marked-wrong").count() === 0) {
        await writeClip("practice", frames, 900);
        await page.close();
        return;
      }
    }
    await page.close();
  }
  throw new Error("No question was answered correctly. Run it again.");
}

/** Four pages on a phone, side by side. */
async function photographPhones(browser: Browser) {
  const width = 390, height = 844, gap = 44;
  const paths = ["/", "/literatura/pod-igoto", "/testove", "/matura"];
  const phones: OverlayOptions[] = await Promise.all(paths.map(async (path, index) => {
    const page = await openPage(browser, path, width, height, { scale: 1.5 });
    await page.waitForTimeout(900);
    const screen = await sharp(await page.screenshot()).resize(width, height).composite([{ input: roundedMask(width, height, 36), blend: "dest-in" }]).png().toBuffer();
    await page.close();
    const frame = Buffer.from(`<svg width="${width + 20}" height="${height + 20}"><rect width="${width + 20}" height="${height + 20}" rx="46" fill="#17302f"/></svg>`);
    return { input: await sharp(frame).composite([{ input: screen, left: 10, top: 10 }]).png().toBuffer(), left: index * (width + 20 + gap), top: 0 };
  }));
  const sheet = await sharp({ create: { width: 4 * (width + 20) + 3 * gap, height: height + 20, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(phones).png().toBuffer();
  await sharp(sheet).resize({ width: 1400 }).webp({ quality: 86 }).toFile(join(folder, "phone.webp"));
  console.log("phone.webp");
}

await mkdir(folder, { recursive: true });
const browser = await chromium.launch(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {});
try {
  await Promise.all([recordBanner(browser), recordWorks(browser), photographPhones(browser)]);
  // Filmed alone, so other recordings do not slow the page down.
  await recordOpening(browser);
  await recordPractice(browser);
} finally {
  await browser.close();
}
