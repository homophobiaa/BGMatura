# Public-page performance (#143)

Measured 2026-12-15 on a local production build (`next build` + `next start`) with the starter content, using Playwright
Chromium as a mid-range phone: 390×844 viewport, 4× CPU slowdown, 150 ms latency and 1.6 Mbit/s download. Values are
read from the browser's own Performance APIs (LCP, layout shifts, long tasks). Run-to-run spread is about ±30 %, so
compare like with like.

| Page | LCP | CLS | Blocking time (sum of long tasks over 50 ms) |
| --- | --- | --- | --- |
| `/` | 1.5–1.9 s | 0 | 330–720 ms |
| `/uchi`, `/avtori`, `/balgarski-ezik`, `/testove`, `/matura` | 1.2–1.4 s | 0–0.001 | 230–320 ms |
| `/literatura` before | 1.6–2.3 s | 0 | 710–1150 ms |
| `/literatura` after | 1.2–1.8 s | 0 | 340–590 ms |

All pages are within the "good" LCP (≤ 2.5 s) and CLS (≤ 0.1) thresholds. About 230 KB of JavaScript (70 KB gzipped)
is React itself and is the floor for every page.

## Fix made

Catalog lists (`.learning-scroll-reveal`: literature, authors, practice topics, language topics, search results) now
use `content-visibility: auto` with a remembered intrinsic size (`src/app/learning-motion.css`). Setting up dozens of
cards with scroll-driven reveals and hover styles at load was the main cost on `/literatura`; the browser now renders
a card only as it nears the viewport. `overflow-clip-margin` keeps the hover lift, top rule and focus rings unclipped.
The motion harness (no layout shift while scrolling, frame budgets, axe) passes with it.

## Checked and left as is

- **Zod in the browser.** Practice and exam clients validate API responses with Zod (about 30 KB gzipped). It loads
  only on pages that start or run an attempt; on catalogs it appears only as a background prefetch of linked pages.
- **Lighthouse** was not used: measuring with the project's Playwright browser avoids an extra tool and gives the same
  Core Web Vitals. Measure again on the real host once deployed (#148); network and CDN dominate there.
