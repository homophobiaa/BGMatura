import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { createMotionContent, motionSurfaces } from "./support/motion-fixtures";

/**
 * The motion quality harness (documentation/FEATURES/motion-quality.md). Thresholds live here and are
 * recorded in that document; change both together.
 */
const budgets = {
  /** Cumulative layout shift while loading and scrolling the whole page. Google's "good" is 0.1. */
  layoutShift: 0.02,
  /** Main-thread tasks longer than this during the scripted scroll count as jank. */
  longTaskMs: 120,
  /**
   * 95th percentile frame time during the scripted scroll with the CPU slowed four times. Within this
   * the page always passes. Above it, the page passes only if the same scroll with every animation
   * and transition switched off, measured right after on the same machine, is nearly as slow
   * (`frameOverBaseline`): then the machine is slow, not our motion. Shared CI runners vary too much
   * for an absolute number alone (documentation/FEATURES/motion-quality.md).
   */
  frameP95Ms: 66,
  /** How much slower than the motion-free baseline the p95 frame may be when it is over `frameP95Ms`. */
  frameOverBaseline: 1.5,
  cpuThrottling: 4,
} as const;

const content = createMotionContent();
const surfaces = motionSurfaces(content.slugs);

test.beforeAll(async () => content.create());
test.afterAll(async () => content.remove());

async function open(page: Page, path: string) {
  const response = await page.goto(path);
  expect(response?.status(), path).toBe(200);
  await page.waitForLoadState("networkidle");
}

/** Scrolls to the bottom in small steps, one per frame, the way a reader flicks through a page. */
async function scrollThrough(page: Page) {
  await page.evaluate(async () => {
    const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    for (let step = 0; step < 80; step++) {
      const before = scrollY;
      scrollBy(0, Math.round(innerHeight / 6));
      await frame();
      if (scrollY === before) break;
    }
  });
}

/** Animations still running once the page has settled: scroll-driven, infinite, or stuck transitions. */
function runningAnimations() {
  return document.getAnimations()
    .filter((animation) => animation.playState === "running")
    .map((animation) => {
      const target = animation.effect instanceof KeyframeEffect ? animation.effect.target : null;
      return `${animation.constructor.name} ${target instanceof Element ? target.tagName.toLowerCase() + (target.className ? `.${String(target.className).split(" ")[0]}` : "") : "?"}`;
    });
}

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  for (const surface of surfaces) {
    test(`${surface.name}: content and controls are there and nothing keeps moving`, async ({ page }) => {
      await open(page, surface.path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByRole("main").locator("a[href], button").filter({ visible: true }).first()).toBeVisible();
      await scrollThrough(page);
      // Short fades of at most `base` are allowed on entry; after that nothing may still run.
      await page.waitForTimeout(400);
      expect(await page.evaluate(runningAnimations)).toEqual([]);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});

test.describe("performance budgets", () => {
  // One at a time, in the "performance" project, which starts only after the desktop tests (playwright.config.ts):
  // parallel pages compete for the CPU and would make frame times meaningless.
  test.describe.configure({ mode: "serial" });
  // Chromium only exposes CPU throttling and long-task timing through the DevTools protocol.
  test.skip(({ browserName }) => browserName !== "chromium");

  /** Scrolls through the page with the CPU slowed and returns the steady-state 95th percentile frame time. */
  async function scrollFrameP95(page: Page) {
    const session = await page.context().newCDPSession(page);
    await session.send("Emulation.setCPUThrottlingRate", { rate: budgets.cpuThrottling });
    await page.evaluate(() => { (window as unknown as { __motion?: { longTasks: number[] } }).__motion?.longTasks.splice(0); });
    const frames = await page.evaluate(async () => {
      const times: number[] = [];
      let last = performance.now();
      const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => {
        const now = performance.now();
        times.push(now - last);
        last = now;
        resolve();
      }));
      // Down to the end and back up, again and again, until there are enough frames for a percentile: on a
      // short page a single pass gives a handful of frames, and its "95th percentile" is just the slowest one.
      let direction = 1;
      for (let step = 0; step < 240 && times.length < 62; step++) {
        const before = scrollY;
        scrollBy(0, direction * Math.round(innerHeight / 6));
        await frame();
        if (scrollY === before) {
          if (document.documentElement.scrollHeight <= innerHeight + 1) break;
          direction = -direction;
        }
      }
      return times;
    });
    await session.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    await session.detach();
    // The first frames absorb the switch to the slowed CPU; a short page gives too few frames for a percentile.
    const steady = frames.slice(2);
    const sorted = steady.toSorted((left, right) => left - right);
    return { p95: sorted[Math.floor(sorted.length * 0.95)] ?? 0, count: steady.length };
  }

  for (const surface of surfaces) {
    test(`${surface.name}: no layout shift, no long tasks and smooth frames while scrolling`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== "performance", "Measured once, in the performance project.");
      await page.addInitScript(() => {
        const record = { shift: 0, longTasks: [] as number[], shifted: [] as string[] };
        Object.assign(window, { __motion: record });
        new PerformanceObserver((list) => {
          type Shift = PerformanceEntry & { value: number; hadRecentInput: boolean; sources: { node: Node | null }[] };
          for (const entry of list.getEntries() as Shift[]) {
            if (entry.hadRecentInput) continue;
            record.shift += entry.value;
            // Name what moved, so a failure says where to look.
            for (const { node } of entry.sources) {
              if (node instanceof Element) record.shifted.push(`${entry.value.toFixed(3)} ${node.tagName.toLowerCase()}${node.id ? `#${node.id}` : ""}.${String(node.className).split(" ").slice(0, 3).join(".")}`);
            }
          }
        }).observe({ type: "layout-shift", buffered: true });
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) record.longTasks.push(entry.duration);
        }).observe({ type: "longtask" });
      });
      await open(page, surface.path);

      const motion = await scrollFrameP95(page);
      const record = await page.evaluate(() => (window as unknown as { __motion: { shift: number; longTasks: number[]; shifted: string[] } }).__motion);
      expect(record.shift, `cumulative layout shift from ${record.shifted.join(", ")}`).toBeLessThanOrEqual(budgets.layoutShift);
      expect(record.longTasks.filter((duration) => duration > budgets.longTaskMs), "long tasks while scrolling").toEqual([]);

      let measured = `CLS ${record.shift.toFixed(4)}, p95 frame ${motion.p95.toFixed(1)} ms over ${motion.count} frames, long tasks ${JSON.stringify(record.longTasks.map(Math.round))}`;
      if (motion.count >= 10 && motion.p95 > budgets.frameP95Ms) {
        // Over the absolute budget: compare with the same scroll without any motion on this machine, now.
        await open(page, surface.path);
        await page.addStyleTag({ content: "*, *::before, *::after { animation: none !important; transition: none !important; }" });
        const baseline = await scrollFrameP95(page);
        measured += `; motion-free baseline p95 ${baseline.p95.toFixed(1)} ms`;
        testInfo.annotations.push({ type: "measured", description: measured });
        expect(motion.p95, `95th percentile frame time (motion-free baseline ${baseline.p95.toFixed(1)} ms)`).toBeLessThanOrEqual(baseline.p95 * budgets.frameOverBaseline);
        return;
      }
      testInfo.annotations.push({ type: "measured", description: measured });
    });
  }
});

test.describe("accessibility of motion states", () => {
  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    test.describe(`prefers-reduced-motion: ${reducedMotion}`, () => {
      test.use({ reducedMotion });

      for (const surface of surfaces) {
        test(`${surface.name}: no serious or critical axe violations after scrolling`, async ({ page }, testInfo) => {
          test.skip(testInfo.project.name === "tablet-chromium", "Desktop and mobile cover both layouts.");
          await open(page, surface.path);
          await scrollThrough(page);
          await page.evaluate(() => scrollTo(0, 0));
          await page.waitForTimeout(400);
          const scan = new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]);
          // A scroll reveal fades cards in as they enter the viewport, and axe reads that passing opacity as
          // low contrast. Colours are the same in both runs, so contrast is judged on the settled,
          // reduced-motion page.
          if (reducedMotion === "no-preference") scan.disableRules(["color-contrast"]);
          const { violations } = await scan.analyze();
          const serious = violations
            .filter((violation) => violation.impact === "serious" || violation.impact === "critical")
            .map((violation) => `${violation.id}: ${violation.nodes.map((node) => node.target.join(" ")).slice(0, 3).join(", ")}`);
          expect(serious).toEqual([]);
        });
      }
    });
  }
});

test.describe("keyboard paths", () => {
  test("the skip link and the homepage controls are reachable, visible and focused in order", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === "mobile-chromium", "Phones have no hardware keyboard by default.");
    await open(page, "/");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Към съдържанието" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press("Enter");
    // From the main content, every focus stop is visible on screen when it receives focus.
    for (let stop = 0; stop < 15; stop++) {
      await page.keyboard.press("Tab");
      const focused = page.locator(":focus");
      await expect(focused).toBeInViewport({ ratio: 0.5 });
      const outline = await focused.evaluate((element) => {
        const style = getComputedStyle(element);
        return style.outlineStyle !== "none" && style.outlineWidth !== "0px" || style.boxShadow !== "none";
      });
      expect(outline, `focus indicator on stop ${stop + 1}`).toBe(true);
    }
  });

  test("a reading page keeps keyboard scrolling and its headings reachable", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === "mobile-chromium", "Phones have no hardware keyboard by default.");
    await open(page, `/literatura/${content.slugs.work}`);
    await page.locator("main").click({ position: { x: 5, y: 5 } });
    const before = await page.evaluate(() => scrollY);
    await page.keyboard.press("PageDown");
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before);
    // Content revealed near the bottom can still grow the page while End scrolls, so press again until it settles.
    await expect.poll(async () => {
      await page.keyboard.press("End");
      return page.evaluate(() => Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 2);
    }).toBe(true);
    await page.keyboard.press("Home");
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  });
});

/** View Transition pseudo-element animations seen while `action` runs, as "pseudo-element animation-name duration". */
async function viewTransitionAnimations(page: Page, action: () => Promise<void>) {
  await page.evaluate(() => {
    const seen = new Set<string>();
    Object.assign(window, { __transitions: seen });
    const record = () => {
      for (const animation of document.getAnimations()) {
        const effect = animation.effect;
        if (!(effect instanceof KeyframeEffect) || !effect.pseudoElement?.includes("view-transition")) continue;
        const name = animation instanceof CSSAnimation ? animation.animationName : "";
        seen.add(`${effect.pseudoElement} ${name} ${String(effect.getTiming().duration)}`);
      }
      requestAnimationFrame(record);
    };
    requestAnimationFrame(record);
  });
  await action();
  await page.waitForTimeout(1200);
  return page.evaluate(() => [...(window as unknown as { __transitions: Set<string> }).__transitions]);
}

test.describe("site chrome (#254)", () => {
  test("the header stays at the top while reading and condenses with a shadow once the page scrolls", async ({ page }) => {
    await open(page, "/literatura");
    const header = page.locator("header.site-header");
    await expect(header).toHaveAttribute("data-sticky", "");
    // The vertical scale of the visible bar: 1 at the top of the page, smaller once condensed.
    const surfaceTransform = () => page.locator(".site-header-surface").evaluate((element) => new DOMMatrix(getComputedStyle(element).transform).d);
    expect(await surfaceTransform()).toBe(1);
    await page.evaluate(() => scrollTo(0, 600));
    await expect.poll(async () => (await header.boundingBox())?.y).toBe(0);
    await expect(header).toBeInViewport();
    // A scrub on the root scroller: the bar is shorter (scaled from the top), the layout box is not.
    await expect.poll(surfaceTransform).toBeLessThan(0.9);
    expect(await header.evaluate((element) => element.getBoundingClientRect().height)).toBe(72);
    await page.evaluate(() => scrollTo(0, 0));
    await expect.poll(surfaceTransform).toBe(1);
  });

  test("keyboard focus is never hidden under the sticky header", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === "mobile-chromium", "Phones have no hardware keyboard by default.");
    await open(page, "/literatura");
    await page.locator("main").focus();
    for (let stop = 0; stop < 30; stop++) {
      await page.keyboard.press("Tab");
      const covered = await page.evaluate(() => {
        const focused = document.activeElement;
        // Past the last control focus returns to the document; the header itself is never under the header.
        if (!(focused instanceof HTMLElement) || focused === document.body || focused.closest("header.site-header")) return null;
        const barBottom = document.querySelector(".site-header-surface")?.getBoundingClientRect().bottom ?? 0;
        const box = focused.getBoundingClientRect();
        return box.top < barBottom - 1 ? `${focused.tagName} ${focused.textContent?.trim().slice(0, 40)} at ${box.top}` : null;
      });
      expect(covered, `focus stop ${stop + 1}`).toBeNull();
    }
  });

  test("a link navigation plays the page transition while the header stays put", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-chromium", "The desktop navigation is the trigger here.");
    await open(page, "/literatura");
    const animations = await viewTransitionAnimations(page, () => page.getByRole("navigation", { name: "Основна навигация" }).getByRole("link", { name: "Учи", exact: true }).click());
    await expect(page).toHaveURL(/\/uchi$/);
    expect(animations.some((entry) => entry.includes("page-exit"))).toBe(true);
    expect(animations.some((entry) => entry.includes("page-enter"))).toBe(true);
    // The indicator slides from Литература to Учи; the header itself has no animation.
    expect(animations.some((entry) => entry.startsWith("::view-transition-group(site-nav-indicator)"))).toBe(true);
    expect(animations.filter((entry) => entry.includes("(site-header)"))).toEqual([]);
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("the page transition is a crossfade of at most `base`, and the indicator does not slide", async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== "desktop-chromium", "The desktop navigation is the trigger here.");
      await open(page, "/literatura");
      const animations = await viewTransitionAnimations(page, () => page.getByRole("navigation", { name: "Основна навигация" }).getByRole("link", { name: "Учи", exact: true }).click());
      await expect(page).toHaveURL(/\/uchi$/);
      const pageAnimations = animations.filter((entry) => /page-|_t_/.test(entry));
      expect(pageAnimations.some((entry) => entry.includes("page-fade-in"))).toBe(true);
      expect(pageAnimations.filter((entry) => entry.includes("page-enter ") || entry.includes("page-exit "))).toEqual([]);
      for (const entry of pageAnimations) expect(Number(entry.split(" ").at(-1)), entry).toBeLessThanOrEqual(200);
      expect(animations.filter((entry) => entry.includes("site-nav-indicator") && !entry.endsWith(" 0"))).toEqual([]);
    });
  });
});

/** Names of the CSS animations that follow the scroll (view or scroll timelines) on the page. */
function scrollLinkedAnimationNames() {
  return [...new Set(document.getAnimations()
    .filter((animation) => animation.timeline !== null && animation.timeline !== document.timeline)
    .map((animation) => animation instanceof CSSAnimation ? animation.animationName : "?"))].sort();
}

test.describe("scroll reveals and hero motion (#255)", () => {
  test("reading pages reveal their sections, draw heading rules and move the hero's layers with the scroll", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-chromium", "The same CSS runs at every width.");
    await open(page, `/literatura/${content.slugs.work}`);
    await scrollThrough(page);
    const names = await page.evaluate(scrollLinkedAnimationNames);
    for (const expected of ["reveal-draw-x", "reveal-rise", "site-header-condense-surface"]) expect(names, expected).toContain(expected);

    await open(page, "/literatura");
    const heroNames = await page.evaluate(scrollLinkedAnimationNames);
    for (const expected of ["hero-art-drift", "hero-grid-drift", "hero-parallax-up", "hero-parallax-down"]) expect(heroNames, expected).toContain(expected);
    // The heading and the lede never move with the scroll.
    const movingText = await page.evaluate(() => document.getAnimations()
      .filter((animation) => animation.effect instanceof KeyframeEffect && animation.effect.target instanceof Element && animation.effect.target.closest("h1, .hero-panel .text-body-lg"))
      .length);
    expect(movingText).toBe(0);
  });

  test("count-up numbers keep the real number as text for readers, crawlers and copy", async ({ page }) => {
    await open(page, "/literatura");
    const numbers = page.locator(".hero-panel .count-up");
    expect(await numbers.count()).toBeGreaterThan(0);
    const first = numbers.first();
    await expect(first).toHaveText(/^\d+$/);
    const generated = await first.evaluate((element) => getComputedStyle(element, "::after").content);
    // The counter drawn on top carries empty alternative text, so it is never read twice.
    expect(generated).toContain('/ ""');
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("no reveal, parallax or counter is attached, and numbers are plain text", async ({ page }) => {
      for (const path of ["/literatura", `/literatura/${content.slugs.work}`, "/avtori?izgled=hronologiya"]) {
        await open(page, path);
        await scrollThrough(page);
        expect(await page.evaluate(scrollLinkedAnimationNames), path).toEqual([]);
      }
      await open(page, "/literatura");
      const first = page.locator(".count-up").first();
      expect(await first.evaluate((element) => getComputedStyle(element, "::after").content)).toBe("none");
      expect(await first.evaluate((element) => getComputedStyle(element).webkitTextFillColor)).not.toBe("rgba(0, 0, 0, 0)");
    });
  });
});

test.describe("micro-interactions and reading aids (#256)", () => {
  const lessonPath = () => `/balgarski-ezik/${content.slugs.lesson}`;

  test("the contents marker slides to the chapter being read", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-chromium", "The marker is drawn beside the text on wide screens.");
    await open(page, lessonPath());
    const marker = page.locator(".reading-contents-marker");
    const offset = () => marker.evaluate((element) => new DOMMatrix(getComputedStyle(element).transform).m42);
    // Brings a chapter heading just above the line where it counts as the one being read.
    const readChapter = (name: string) => page.evaluate((text) => {
      const heading = [...document.querySelectorAll("h2")].find((element) => element.textContent === text);
      if (heading) scrollTo(0, scrollY + heading.getBoundingClientRect().top - innerHeight * 0.2);
    }, name);
    const contents = page.getByRole("navigation", { name: "Съдържание" });

    await readChapter("Втора част");
    await expect(contents.getByRole("link", { name: "Втора част" })).toHaveAttribute("aria-current", "location");
    await expect(marker).toHaveAttribute("data-visible", "");
    await page.waitForTimeout(500);
    const second = await offset();
    expect(second).toBeGreaterThan(0);

    await readChapter("Трета част");
    await expect(contents.getByRole("link", { name: "Трета част" })).toHaveAttribute("aria-current", "location");
    await expect.poll(offset).toBeGreaterThan(second);
  });

  test("back to top appears after a screen, is unreachable while hidden, and returns focus to the heading", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === "tablet-chromium", "Desktop and mobile cover both layouts.");
    await open(page, lessonPath());
    const button = page.getByRole("button", { name: "Към началото на страницата" });
    await expect(button).toBeHidden();
    await page.evaluate(() => scrollTo(0, innerHeight * 2));
    await expect(button).toBeVisible();
    await button.click();
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
    await expect(button).toBeHidden();
  });

  test("cards turn towards a mouse pointer", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-chromium", "Tilt needs a fine pointer that can hover.");
    await open(page, "/literatura");
    const card = page.locator(".card-lift").first();
    await card.scrollIntoViewIfNeeded();
    const box = await card.boundingBox();
    if (!box) throw new Error("No catalog card to point at.");
    await page.mouse.move(box.x + box.width * 0.9, box.y + box.height * 0.1);
    await page.mouse.move(box.x + box.width * 0.9 + 2, box.y + box.height * 0.1 + 2);
    await expect.poll(() => card.evaluate((element) => element.style.getPropertyValue("--tilt-y"))).not.toBe("");
    await page.mouse.move(0, 0);
    await expect.poll(() => card.evaluate((element) => element.style.getPropertyValue("--tilt-y"))).toBe("");
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("cards do not tilt and back to top only fades", async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== "desktop-chromium", "Tilt needs a fine pointer that can hover.");
      await open(page, "/literatura");
      const card = page.locator(".card-lift").first();
      await card.scrollIntoViewIfNeeded();
      const box = await card.boundingBox();
      if (!box) throw new Error("No catalog card to point at.");
      await page.mouse.move(box.x + box.width * 0.9, box.y + box.height * 0.1);
      await page.mouse.move(box.x + box.width * 0.9 + 2, box.y + box.height * 0.1 + 2);
      await page.waitForTimeout(200);
      expect(await card.evaluate((element) => getComputedStyle(element).transform)).toBe("none");

      await open(page, lessonPath());
      const transition = await page.locator(".back-to-top").evaluate((element) => getComputedStyle(element).transitionProperty);
      expect(transition).not.toMatch(/translate|scale/);
    });
  });
});

test.describe("hero drawings (#268)", () => {
  /** Names of the ambient loops running on the hero drawing. */
  function ambientLoops() {
    return document.getAnimations()
      .filter((animation) => animation.playState === "running")
      .map((animation) => (animation as CSSAnimation).animationName)
      .filter((name) => /^hero-(ambient|loop)-/.test(name));
  }

  test("keep moving after they are drawn, and the pause control stops them on every page until resumed", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-chromium", "The drawing is shown from the md breakpoint.");
    await open(page, "/balgarski-ezik");
    const drawing = page.locator(".hero-ambient");
    // The drawing keeps its one-time draw-in class (tailwind-merge used to drop it beside stroke-draw-quick).
    await expect(drawing).toHaveClass(/(^|\s)stroke-draw(\s|$)/);
    await expect.poll(() => page.evaluate(ambientLoops)).toEqual(expect.arrayContaining([
      "hero-ambient-orbit", "hero-ambient-breathe", "hero-ambient-float", "hero-loop-rewrite", "hero-loop-pencil",
    ]));

    const pause = page.getByRole("button", { name: "Спри анимацията на рисунката" });
    await pause.click();
    await expect(page.getByRole("button", { name: "Пусни анимацията на рисунката" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-ambient-motion", "paused");
    expect(await page.evaluate(ambientLoops)).toEqual([]);

    // Remembered on other pages and after reloading.
    await open(page, "/testove");
    await expect(page.getByRole("button", { name: "Пусни анимацията на рисунката" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-ambient-motion", "paused");
    expect(await page.evaluate(ambientLoops)).toEqual([]);

    await page.getByRole("button", { name: "Пусни анимацията на рисунката" }).click();
    await expect(page.locator("html")).not.toHaveAttribute("data-ambient-motion", /.*/);
    await expect.poll(() => page.evaluate(ambientLoops)).toEqual(expect.arrayContaining(["hero-ambient-orbit", "hero-loop-rewrite"]));
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("nothing loops and the pause control is not shown", async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== "desktop-chromium", "The drawing is shown from the md breakpoint.");
      await open(page, "/balgarski-ezik");
      await page.waitForTimeout(2500);
      expect(await page.evaluate(ambientLoops)).toEqual([]);
      await expect(page.getByRole("button", { name: /анимацията на рисунката/ })).toBeHidden();
    });
  });
});
