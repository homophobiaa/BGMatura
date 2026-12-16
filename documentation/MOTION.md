# Motion foundation

The rules for motion (tiers, tokens, choreography, reduced motion, budget) are in
[.claude/DESIGN.md, section 10](../.claude/DESIGN.md#10-motion). This document records
**why the tooling was chosen**, what it costs, and **how to measure** the budget.

## Where it lives

| File | Owns |
| --- | --- |
| `src/app/globals.css` | Motion tokens as CSS custom properties: `--duration-*`, `--stagger-*`, `--motion-distance-*` (all 0 with reduced motion), and the Tailwind easing utilities `ease-standard`, `ease-enter`, `ease-exit`, `ease-spring-calm`, `ease-spring-expressive`. |
| `src/lib/motion.ts` | The same values typed for scripts, `staggerDelay()`, and the spring physics that generate the CSS `linear()` spring curves. |
| `src/lib/motion.test.ts` | Fails when the CSS tokens and the typed module drift apart, and checks the scales and springs. |
| `src/lib/reduced-motion.ts` | `usePrefersReducedMotion()`, `prefersReducedMotion()`, `subscribeToReducedMotion()`: the single reduced-motion check for scripts. |
| `src/test-support/match-media.ts` | A controllable `window.matchMedia` for jsdom component tests. |
| `src/lib/route-motion.ts` | `isFocusRoute()` (exam attempts, practice sessions, admin) and `pageTransitionKey()`: which routes get the sticky header and when a navigation animates. |
| `src/app/site-motion.css` | The site chrome: page transitions, the sticky condensing header, the sliding active-link indicator, and the mobile menu (#254). |
| `src/components/page-transition.tsx` | The keyed `<ViewTransition>` around every page in the root layout. Its `data-motion-tier` (`public` or `focus`) scopes scroll reveals to public pages. |
| `src/app/scroll-motion.css` | Scroll-driven reveal utilities, drawn heading rules, reading-block reveals, count-up numbers, hero parallax, the timeline's dots and decades, and the practice question meters (#255). |
| `src/components/count-up.tsx` | `CountUp`: a whole number that counts up; its text is always the real number. |
| `src/app/micro-interactions.css` | Focus rings, button press/ripple/sheen, arrow and icon nudges, link underlines, card tilt and glow, the contents marker, back to top, the result celebration, and admin page entrances (#256). |
| `src/components/pointer-effects.tsx` | `PointerEffects`, mounted once in the root layout. It sets the card tilt variables and plays the button ripple (about 1 KB). |
| `src/components/back-to-top.tsx`, `src/components/celebration-sparks.tsx` | The back-to-top button, and the sparks of a good result. |

Use the tokens in Tailwind classes with arbitrary values, for example
`transition-opacity duration-(--duration-base) ease-standard motion-reduce:transition-none`,
and in CSS with `var(--duration-moderate)` or `translate: 0 var(--motion-distance-md)`.

## Site chrome (#254)

### Page transitions

`PageTransition` wraps the page in the root layout in a React `<ViewTransition>` keyed by
`pageTransitionKey(pathname)`. Next.js 16.5 runs every `<Link>` and `router.push()` navigation as a
React transition and needs no configuration for this (`node_modules/next/dist/docs/app/guides/view-transitions.md`).
When the key changes the old page exits and the new page enters:

| Part | Animation | Reduced motion |
| --- | --- | --- |
| Old page (`.page-exit`) | `base` 200ms, `ease-exit`: fades out, rises by `sm`, blurs 2px | `base` crossfade |
| New page (`.page-enter`) | `slow` 480ms, `ease-enter`, after two thirds of `base`: fades in from `lg` below with a 4px blur | `base` crossfade |
| Header (`site-header`) | None: it is the anchor, and its old snapshot is hidden | None |
| Active-link indicator (`site-nav-indicator`) | Morphs from the old link to the new one on the expressive spring | Jumps |
| Catalog card → detail header (`.learning-morph`) | Unchanged (#184) | Unchanged |

`default="none"` means nothing else animates. Server actions, `router.refresh()`, and
query-string changes keep the same key, so the exam and practice screens never get a page
transition while a student answers. All admin pages share one key. Back and forward never animate,
because React skips view transitions on `popstate`. Full page loads, such as the search form or
signing out, use CSS cross-document view transitions (`@view-transition { navigation: auto }`)
only when motion is welcome.

### Header

- **Sticky** on every page except `isFocusRoute()` pages. Exam and practice screens pin their own
  timer bar, and admin editors pin their own panels.
- **Keeping clear of the header.** `--site-header-height` (4.5rem) is the height of the header's
  layout box. Sticky panels (the reading table of contents, the exam start panel, the about index)
  sit below it, and `scroll-padding-top` keeps anchors and focused controls clear of it
  (WCAG 2.4.11).
- **Condensing** is a scrub on the root scroll timeline over the first 96px of scrolling:
  - the visible bar (`.site-header-surface`) scales from 72px to 60px from the top;
  - the row moves up 6px and the logo shrinks to 0.92;
  - a pre-drawn shadow fades in (opacity only).

  The header's layout box never changes height, so nothing below it moves. Presses on the
  uncovered 12px strip pass through to the page (`pointer-events`). Without scroll-driven
  animations the shadow is shown at a fixed opacity. With reduced motion the header simply stays
  full height.
- **Mobile menu.**
  - The panel wipes open from the top (`clip-path`) while it fades in.
  - Its search field and links slide in `tight` apart.
  - A dimmed backdrop fades in.
  - The menu and close icons turn into place on the expressive spring.
  - With reduced motion all of this is a `base` fade.

## Scroll reveals and hero motion (#255)

Everything here is a CSS scroll-driven animation inside `@supports (animation-timeline: view())`
and `prefers-reduced-motion: no-preference`. Reveals use `entry` ranges, so a block is in place
while it is still in the lower part of the viewport, before anyone reads it. Scrolling back plays
them backwards. Reveals are scoped to `[data-motion-tier="public"]`: the same component on a focus
screen, such as the editors' lesson preview, stays still.

| Class or element | What it does |
| --- | --- |
| `.reveal-rise`, `.reveal-left`, `.reveal-right`, `.reveal-zoom`, `.reveal-focus`, `.reveal-pop`, `.reveal-line` | Utilities: rise by `lg`, slide in from either side by `lg`, zoom from 0.94, come into focus (6px blur), spring in (decoration only), or draw a divider from the left. `--reveal-end` adjusts the range. |
| `.section-heading` | A short coral rule under a section heading (finished design). With motion the heading slides in and the rule draws. In a reading body only the rule draws, because the heading keeps its line wipe (#186). |
| `.learning-content` blocks | Paragraphs rise, list items slide in one by one, example boxes zoom, and quotes come into focus while a coral rule grows down their side. `h2` gets the drawn rule. |
| `.count-up` (`CountUp`) | The real number is the text. With motion the text is painted transparent and a generated `counter()` (alternative text `""`) counts from `--count-from` to `--count-to` over a registered `@property --count`. Tabular digits keep the width. It counts once on load (hero facts and result counts) or scrubs with the scroll (`data-trigger="scroll"`). The counter animates a custom property on the main thread, so use it for a handful of numbers, never for every item of a long list. Timeline years stopped counting in #256 for this reason. Forced colours and reduced motion show the plain number. |
| `PageHero` | Two pale orbs bloom in and drift in opposite directions, the dotted grid and the line drawing drift at their own speeds (root scroll timeline over the first 512px), a sheen sweeps once, the eyebrow slides in, and whole-number facts count up. The heading and lede never move. `/tarsene` now uses `PageHero` with a new `search` drawing. |
| Literature timeline | Decade labels slide in, and each entry's dot springs onto the spine. The existing spine draw and entry reveal are unchanged. |
| `/testove` | Subject headings draw their rule, the topic-count pill springs in, and each question meter fills segment by segment. |
| Author index | Letter headings slide in and their divider draws. |

## Micro-interactions and reading aids (#256)

| Where | Interaction | Reduced motion |
| --- | --- | --- |
| Every control | The focus ring appears at once and settles from a 6px to a 2px offset (`base`, calm spring). Only `outline-offset` transitions, which repaints the ring alone. | Ring appears in place |
| `Button` | Settles to 0.97 while pressed. A ripple grows from the pressed point (`PointerEffects` plays the `::after` with the Web Animations API). The primary variant gets a sheen sweep on hover. Ripple and sheen are skipped on focus screens. | Colour only |
| Links and buttons with arrows on public pages and in the header | A trailing arrow or chevron nudges forward by `xs`, and a leading back arrow nudges back. The search icon turns. | None |
| Text links on public pages and in the footer | The underline turns coral. Single-line (`inline-flex`) links also draw a coral bar from the left. | Colour only |
| `.card-lift` on public pages | Turns towards a mouse pointer by at most 3° (`perspective(900px)`, calm spring) and gains a coral glow. The icon badge grows to 1.08. | Existing lift and colours only, no tilt |
| Reading contents | One marker slides to the current chapter by `translateY` / `scaleY`. | Jumps |
| `BackToTop` | Fades, rises by `md` and scales in from 0.8 on the expressive spring; leaves the same way. It is `inert` while hidden. | Fade only |
| Results and the practice summary | Slow ring fill, counted points and outcome counts, tiles rising in, a growing bar, and sparks at 80% or more. | Final state |
| Admin pages | Each page fades and rises by `sm` once, within `base`. | Fade of `base` |

The exam workspace and the practice question screen get none of the decorative hover motion. The
tilt, ripple, nudges, and link bars are scoped to `[data-motion-tier="public"]` or the header.

## Living hero drawings (#268)

The line drawings in `PageHero` (`HeroIllustration` with `ambient`) draw themselves once and then keep
moving gently. Styles: [`src/app/hero-ambient.css`](../src/app/hero-ambient.css).

| Part | Loop |
| --- | --- |
| Dashed ring and coral marks | Orbit together once every 24 s; each mark twinkles in turn |
| Pale disc | Breathes to 1.08 and back (2.6 s) |
| Subject | Floats up 7px and back (2.2 s) |
| Pencil (`/balgarski-ezik`) | The two short lines are wiped and rewritten while the pencil tip travels along them (5 s, linear, in step) |
| Book, checklist, letter | Their text lines, ticks or letter are wiped and rewritten (5 s) |
| Clock | The hands tick round in twelve steps (12 s) |
| Magnifying glass | Scans over the lines of text and back (5 s) |
| Quill | Sways from its nib (3 s) |
| Pages (`/uchi`) | The top sheet lifts and settles (4 s) |

- **Pause control.** These loops last longer than five seconds, so DESIGN.md 10.5 requires a visible
  stop. `AmbientMotionToggle` (a 44px round button on the drawing's corner, „Спри / Пусни анимацията на
  рисунката“) sets `data-ambient-motion="paused"` on `<html>`, which removes every ambient loop. The
  choice is saved in `localStorage` (`bgmatura:ambient-motion`) and applies on every page and tab.
- **Never:** with reduced motion (no loops, and the button is hidden), on focus screens (the rules are
  scoped to `[data-motion-tier="public"]`), or in empty states (they do not pass `ambient`).
- **Structure.** Loops run on wrapper groups (`.hero-ambient-*`, `.hero-loop-draw`, `.hero-loop-move`),
  never on the strokes, so they never override the one-time drawing. The rewrite animates
  `stroke-dashoffset` on the wrapper, which the strokes inherit; everything else is `transform`.
- **Cost.** Measured by the frame budgets (`npm run test:e2e -- --project performance`): every surface
  passed with the loops running.
- **Fixed with it:** `cn()` (tailwind-merge) read `stroke-draw` and `stroke-draw-quick` as two Tailwind
  `stroke-*` colours and dropped `stroke-draw`, so on every page except `/uchi` the drawing never drew
  itself in. `motionClasses` now joins these classes outside `cn`, with a unit test.

## Tooling decision (2026-11-03)

Measured with esbuild 0.28.2, minified, ESM, browser platform, React external, gzip level 6
(`zlib` default). Browser support is the first stable version that enables the feature by default
(caniuse and MDN release notes, checked 2026-11-03).

| Option | Version | Cost (min / gzip) | Support | Decision | Fallback |
| --- | --- | --- | --- | --- | --- |
| **CSS scroll-driven animations** (`animation-timeline: view()` / `scroll()`) | platform | 0 KB | Chrome and Edge 115, Safari 26 (macOS and iOS), Firefox 159 (released 2026-10-27), Samsung Internet 23; about 88% of global usage | **Adopted** for everything tied to scrolling. Runs without JavaScript and off the main thread for `transform` and `opacity`. | Guard with `@supports (animation-timeline: view())` and `@media (prefers-reduced-motion: no-preference)`; outside the guard the content is ordinary stacked, finished markup. |
| **CSS transitions, keyframes, `@starting-style`, `linear()` easing** | platform | 0 KB | `linear()`: Chrome 113, Safari 17.2, Firefox 112 | **Adopted** for state changes and entrances. | Unsupported easing or `@starting-style` falls back to the plain transition or to no entrance; content is unaffected. |
| **View Transitions API** (same document) | platform | 0 KB | Chrome and Edge 111, Safari 18, Firefox 144; about 93% | **Adopted** for page and state transitions (issue #183 and later). | Feature-detect `document.startViewTransition`; without it, or with reduced motion, the change happens instantly. |
| **Motion `animate()` from `motion/mini`** | motion 14.9.0 | 8.1 / **3.2 KB** | Uses the Web Animations API (all current browsers) | **Approved** for the rare case a script must drive an animation (interruptible sequences, values computed at runtime). Lazy-load it with `import()` on the route that needs it. | Without it or with reduced motion: the final state is shown. |
| Motion `animate()` + `scroll()` | motion 14.9.0 | 74.2 / 27.5 KB | — | Not adopted: CSS scroll-driven animations do the same job for 0 KB. | — |
| Motion for React (`motion.div`) | motion 14.9.0 | 130.2 / 44.2 KB | — | Not adopted: over the showcase budget, and React-rendered animation competes with the main thread. | — |
| Motion for React, `LazyMotion` + `m` + `domAnimation` | motion 14.9.0 | 82.1 / 29.9 KB | — | Not adopted: nearly the whole lazy budget for features CSS already has. | — |
| GSAP core | gsap 3.15.0 | 69.0 / 27.1 KB | — | Not adopted. | — |
| GSAP with ScrollTrigger | gsap 3.15.0 | 112.5 / 44.4 KB | — | Not adopted: over the 30 KB lazy cap, and its JavaScript pinning duplicates `position: sticky` plus scroll timelines. | — |
| Lenis (smooth scroll) | lenis 1.3.27 | 18.3 / 5.3 KB | — | **Rejected on principle.** It takes over wheel and touch scrolling, which breaks the rule that scrolling always belongs to the browser. The same applies to every smooth-scroll library. | — |

The measuring script is in this document's appendix so the numbers can be repeated for a
newer version before any of these choices is revisited.

### Consequences

- Scroll-driven scenes are built from `position: sticky` (pinning) and CSS scroll timelines
  (progress). No library computes scroll positions, so keyboard scrolling, anchors, find in page,
  and back/forward keep their native behaviour.
- About 12% of browsers (older Safari and Firefox, older Android WebViews) get the finished,
  stacked layout. That is the intended fallback, not a degraded experience.
- Pages stay Server Components unless they need interaction for other reasons; motion alone is not
  a reason to add `"use client"`.

## Measuring the budget

All measurements go into the pull request with the browser, viewport, and throttling used.
Report only what was measured. A screenshot cannot show smoothness: watch the motion itself.

### Frame rate

1. Chrome DevTools, Performance panel, CPU throttling **4× slowdown** (the mid-range-phone proxy;
   a real mid-range Android phone over remote debugging is better when available).
2. Record while scrolling through the motion with the wheel and with Page Down.
3. In the Frames track, dropped or partially presented frames are failures. The Main track should
   show no Layout or Paint work caused by the animation.

For a repeatable number without DevTools, paste this into the console; it scrolls the page by a fixed
step every frame and reports frame times:

```js
await (async () => {
  const gaps = []; let last = performance.now();
  const end = document.documentElement.scrollHeight - innerHeight;
  scrollTo(0, 0);
  while (scrollY < end - 1) {
    await new Promise(requestAnimationFrame);
    const now = performance.now(); gaps.push(now - last); last = now;
    scrollBy(0, 12);
  }
  gaps.sort((a, b) => a - b);
  const pick = (q) => gaps[Math.floor(q * (gaps.length - 1))].toFixed(1);
  return { frames: gaps.length, median: pick(0.5), p95: pick(0.95), max: pick(1), over16_7: gaps.filter((g) => g > 16.7).length };
})();
```

In CI the frame-time check is relative when needed. A page over the 66 ms p95 budget is compared
with the same scroll with all motion switched off, measured right after on the same runner, and
fails only above 1.5 times that baseline. See `documentation/FEATURES/motion-quality.md`.

### Layout shift and Largest Contentful Paint

The console only opens after the page has loaded, so the observers use `buffered: true` to receive
the entries recorded before they existed. Paste this, then scroll through the page:

```js
window.__motionAudit = { cls: 0, lcp: null };
new PerformanceObserver((list) => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.__motionAudit.cls += e.value; })
  .observe({ type: "layout-shift", buffered: true });
new PerformanceObserver((list) => { const e = list.getEntries().at(-1); window.__motionAudit.lcp = { time: e.startTime, element: e.element?.tagName }; })
  .observe({ type: "largest-contentful-paint", buffered: true });
// ...scroll through the page, then read window.__motionAudit
```

Lighthouse (mobile preset, median of three runs) before and after the change is the reference
for Largest Contentful Paint.

### Added JavaScript per route

Against a production build (`npm run build && npm run start`), load the route in a fresh tab and run:

```js
performance.getEntriesByType("resource").filter((r) => r.initiatorType === "script")
  .reduce((sum, r) => sum + r.transferSize, 0) / 1024;
```

`transferSize` is the compressed size over the network. Compare it with the same route on `main`.
For lazy chunks, repeat after the interaction that loads them.

## Appendix: bundle-cost script

Run in an empty folder outside the repository after
`npm i esbuild motion gsap lenis react react-dom`:

```js
// measure.mjs — node measure.mjs
import { build } from "esbuild";
import { gzipSync } from "node:zlib";

const cases = {
  "motion: animate() (mini)": `import { animate } from "motion/mini"; window.x = animate;`,
  "motion: animate() + scroll()": `import { animate, scroll } from "motion"; window.x = [animate, scroll];`,
  "motion/react: <motion.div>": `import { motion } from "motion/react"; window.x = motion.div;`,
  "motion/react: LazyMotion + m + domAnimation": `import { LazyMotion, m, domAnimation } from "motion/react"; window.x = [LazyMotion, m.div, domAnimation];`,
  "gsap core": `import { gsap } from "gsap"; window.x = gsap;`,
  "gsap + ScrollTrigger": `import { gsap } from "gsap"; import { ScrollTrigger } from "gsap/ScrollTrigger"; gsap.registerPlugin(ScrollTrigger); window.x = gsap;`,
  "lenis": `import Lenis from "lenis"; window.x = Lenis;`,
};

for (const [name, contents] of Object.entries(cases)) {
  const result = await build({
    stdin: { contents, resolveDir: process.cwd(), loader: "js" },
    bundle: true, minify: true, write: false, format: "esm", platform: "browser",
    external: ["react", "react-dom", "react/jsx-runtime"],
    define: { "process.env.NODE_ENV": '"production"' },
  });
  const code = result.outputFiles[0].contents;
  console.log(name, (code.length / 1024).toFixed(1), "KB min", (gzipSync(code).length / 1024).toFixed(1), "KB gzip");
}
```

## Proposed DESIGN.md changes

The owner asked for much more, clearly visible motion. The changes below go past
`.claude/DESIGN.md` section 10 as it is written. They are implemented and wait for the owner to
amend DESIGN.md, which agents do not edit.

### From #254 (page transitions and header)

1. **§10.1 Content tier:** add "the sticky site header's scroll-linked condensing (a scrub over the
   first 96px; the layout box never changes)" to *Allowed*.
2. **§10.1 Content tier:** allow page transitions to enter with `slow` (480ms) and the `lg`
   distance, with up to 4px of blur. Exits stay at `base`.
3. **§10.1 Focus tier:** add "Page transitions play only when a student arrives on or leaves a
   focus screen, never while answering. The site header is not sticky on focus screens."
4. **§10.4 Reduced motion:** add "The sticky header does not condense. Page transitions are a
   `base` crossfade, and the active-link indicator jumps."

### From #255 (scroll reveals and hero motion)

5. **§10.1 Content tier:** allow scroll-scrubbed reveals (`entry` ranges only) of reading blocks,
   including paragraphs, list items, examples and quotes, with the `lg` distance and up to 6px of
   blur. Replace "No scroll-scrubbed animation of reading text" with "Reading text may be revealed
   by a scrub that completes while the block is in the lower part of the viewport. Text never moves
   once it has arrived."
6. **§10.1 Content tier:** allow hero parallax of decorative layers (orbs, dotted grid, line
   drawing) on the root scroll timeline, and count-up numbers whose text is always the real value.
7. **§10.3 rule 5:** allow `reveal-pop` (scale from 0 with a 1.25 overshoot) for small decorative
   marks only: timeline dots and count pills.
8. **§10.3:** add a rule: "Section headings carry a short coral rule that draws itself when the
   heading enters."

### From #256 (micro-interactions, reading aids, results)

9. **§10.3 rule 6:** replace "Hover never moves layout; it may only change colour or a decorative
   underline" with the following. "Hover never moves layout. It may change colour, draw a
   decorative underline, nudge an icon by `xs`, and, on fine pointers on public pages, tilt a card
   towards the pointer by at most 3° with a soft glow."
10. **§10.3 rule 4:** allow a 3° 3D tilt of a whole card, text included. The text is not rotated
   on its own.
11. **§10.1 Focus tier:** move "result review" out of the focus tier into a new **Celebration** row:
   - the score ring may fill over 1.2s;
   - scores and counts may count up;
   - outcome tiles and the result bar may stagger;
   - a good score (80% or more) may send out a one-off spark burst that ends within 2s.

   The exam and practice answering screens stay in the focus tier.
12. **§10.8:** add "Focus rings appear immediately and may settle from a looser offset within
   `base`. The ring itself is never faded in."
13. **§10.1:** add the back-to-top button and the table-of-contents marker to the Content tier as
   state transitions.

### From #268 (living hero drawings)

14. **§10.1 Showcase and Content tiers:** allow ambient loops on the decorative hero drawing only (orbit,
   breathing, float, and a subject loop such as the pencil rewriting its lines), with the pause control
   10.5 already requires, and never with reduced motion. Text and the heading never take part.
