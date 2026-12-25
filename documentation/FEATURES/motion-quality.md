# Motion quality harness

Automated checks that keep the site's motion (DESIGN.md §10) from quietly breaking accessibility or
speed. Issue #189.

## What runs where

| Check | File | Runs in CI |
|---|---|---|
| Reduced motion: content and controls present, nothing still running, no horizontal overflow | `tests/browser/motion.spec.ts` | yes, desktop, mobile and tablet |
| Layout shift, long tasks and frame time while scrolling, CPU slowed 4× | `tests/browser/motion.spec.ts` | yes, desktop only |
| axe scan (WCAG 2.1 A/AA, serious and critical) with motion on and off | `tests/browser/motion.spec.ts` | yes, desktop and mobile |
| Keyboard paths: skip link, visible focus stops, keyboard scrolling on a reading page | `tests/browser/motion.spec.ts` | yes, desktop and tablet |
| Site chrome (#254): sticky, condensing header; keyboard focus never under the header; page transition and sliding indicator on navigation; `base` crossfade with reduced motion | `tests/browser/motion.spec.ts` | yes (navigation: desktop) |
| Whole pages at 390 and 1280px compared with earlier pictures of them | `tests/browser/visual.spec.ts` | no, on request |

The motion surfaces are listed once in `tests/browser/support/motion-fixtures.ts`: the home page,
`/uchi`, `/za-proekta`, the author index and an author, the literature catalog and a work, the
language catalog and a lesson, `/testove` and `/matura`. Each run creates its own published author,
work, topic and lesson so the reading pages are long enough to scroll. Add a new animated page there.

## Budgets

They live in `budgets` at the top of `motion.spec.ts`. Change the code and this table together.

| Budget | Value | Why |
|---|---|---|
| Cumulative layout shift, load plus full scroll | ≤ 0.02 | Well inside Google's 0.1 "good"; reveals must animate transform and opacity, never layout |
| Long tasks during the scripted scroll | none over 120 ms | A scroll handler or layout thrash shows up here first |
| 95th percentile frame time while scrolling, CPU slowed 4× | ≤ 66 ms, or ≤ 1.5 × the motion-free baseline | 15 fps on a slowed CPU. Measured pages sit at 30–50 ms locally. Shared GitHub runners are noisier: `/uchi` measured 94 ms on CI with no change to its motion (#261). When a page is over 66 ms, the test reopens it with every animation and transition switched off and scrolls again on the same machine. The page fails only if the motion run is more than 1.5 times slower than that baseline. Real jank (scroll handlers, layout thrash) is several times slower and still fails. Layout shift and long tasks stay absolute. |

The scripted scroll moves a sixth of the viewport per frame, down to the end and back up, until it has at least 60 steady frames. On a short page a single pass gave fewer than ten frames, and its "95th percentile" was just the slowest frame. The first two frames are dropped (they absorb the switch to the slowed CPU), and the frame budget is
only judged when at least ten frames remain, because a short page gives too few for a percentile.
Budgets run one test
at a time, because parallel pages compete for the CPU. A failure names the elements that shifted, and
each test records its measurement as a `measured` annotation in the report.

During the axe scan with motion on, the contrast rule is off: a scroll reveal fades cards in while they
enter the viewport, and axe reads that passing opacity as low contrast. The colours are the same in
both modes, so contrast is checked on the settled page with reduced motion.

## Running it

```powershell
npm run db:test:start
npm run test:e2e -- tests/browser/motion.spec.ts
```

Anything after `--` goes to Playwright (one spec, `--grep`, `--project desktop-chromium`).

The picture comparison answers "did this change touch a page I did not mean to touch?". The pages are still (reduced
motion), because living scenes never look the same twice, and have fixed content. The pictures stay on your computer,
in `tests/browser/__screenshots__/`, and not in Git: fonts differ between computers, and one set is 13 MB. Take them
before the change and compare after it; Playwright saves the differences in `test-results/`:

```powershell
npm run test:visual -- --update-snapshots
npm run test:visual
```

## Speed on a phone (2026-12-25, after the redesign)

Production build, Chrome at 390px, CPU slowed 4×, 1.6 Mbit/s with 150 ms delay, starter content:

| Page | Largest content shown | Layout shift | Main thread while the pictures move |
|---|---|---|---|
| `/` | 1.7 s | 0 | 19% |
| `/uchi` | 1.8 s | 0 | 24% |
| `/literatura` | 1.5 s | 0 | 15% |
| A work | 1.8 s | 0 | 15% |
| `/balgarski-ezik` | 1.7 s | 0 | 16% |
| `/testove` | 1.2 s | 0 | 32% |
| `/matura` | 1.7 s | 0 | 30% |
| Search results | 1.1 s | 0 | 0% |

The limit for living scenes is half of the main thread (DESIGN.md 10.6).

## Still manual

Before a release, on real devices:

- Scroll the home page, `/uchi` and a long work page on a mid-range Android phone (Chrome) and an iPhone
  (Safari). Watch for stutter, and check that no text moves while it is being read.
- Safari has no scroll-driven animations yet. Check that pages are complete and static there.
- Use the home page and a reading page with VoiceOver (iOS) and TalkBack (Android): the homepage sections
  read in order, and decorative motion and the hero composition are not announced.
- Turn on the OS reduced-motion setting on each device and confirm the pages are still.
- Use browser zoom at 200% on desktop: no horizontal scrolling, and sticky elements don't cover content.
