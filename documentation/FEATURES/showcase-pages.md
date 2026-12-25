# Learning hub and about page

> Showcase surfaces (DESIGN.md 10.1) beside the homepage, which is described in [home-page.md](home-page.md). Shared hero panels, card feedback, and empty states: [public-surfaces.md](public-surfaces.md). Motion rules: [DESIGN.md section 10](../../.claude/DESIGN.md#10-motion); tooling: [MOTION.md](../MOTION.md).

## Where it lives

| File | Owns |
| --- | --- |
| `src/app/uchi/page.tsx` | Reads a few published works and language lessons and passes them to the hub. |
| `src/features/learning/components/LearningHub.tsx` | The hub (#305): a landscape, four works as pictures, four lessons as lines of a notebook, and the way into Тестове and Пробна матура. |
| `src/app/za-proekta/page.tsx` | Page metadata; renders the about page. |
| `src/features/about/components/AboutProject.tsx` | The about page: introduction, principles with an index, what the student finds, data handling, and the independence statement. |
| `src/features/about/components/about.module.css` | About layout and its scroll-driven motion. |

## Content

- **/uchi** shows up to four published works (with their author) and four published language lessons, using the same public queries as `/literatura` and `/balgarski-ezik` (`getLiteratureCatalog`, `getLanguageCatalog`), so drafts never appear. With nothing published an area says so instead of showing an empty list. The page is rendered per request (`connection()`), like the catalogues.
- **/za-proekta** states only what `.claude/PROJECT_DIRECTION.md` commits to: free, no registration required, optional sign-in that keeps results, accuracy before volume, explanations after practice answers, no automatic score for written answers, independence from МОН. The privacy paragraph follows [student-privacy.md](student-privacy.md). Change these statements together with the direction.

## Motion

Everything is CSS, keyed to view timelines (`animation-timeline: view()`), inside `@media (prefers-reduced-motion: no-preference)` and `@supports (animation-timeline: view())`. Outside that guard, and without support, the pages are the finished static layout. Nothing is pinned and scrolling is never intercepted. The main headings are never animated.

| Page | What moves while scrolling |
| --- | --- |
| /za-proekta | The ruled-paper drawing drifts up and away as the introduction scrolls off and its top sheet settles at an angle; each principle's large numeral rises ahead of its text; from desktop width a sticky index beside the principles marks the one in the middle of the screen; cards and closing sections rise in. |

## Type scale and `cn()`

`cn()` in `src/lib/utils.ts` uses tailwind-merge, which by default reads our type scale (`text-display-md`, `text-caption`, …) as text colours and dropped it whenever a colour such as `text-ink` followed in the same call. `cn()` now knows the type scale (DESIGN.md section 4); `src/lib/utils.test.ts` covers it. This also restores sizes that were silently lost elsewhere, for example the homepage's caption above the title.

## Verification (2026-12-15)

Production build, Playwright Chromium (headless), /uchi and /za-proekta at 320×568, 390×844, 768×1024, and 1280×800, each with reduced motion on and off, scrolled top to bottom 12px per frame:

- no horizontal overflow; with reduced motion `document.getAnimations()` is empty; at the end of the scroll no heading, paragraph, or link in view is below full opacity;
- frame time median 16.6–16.7ms, worst frame 17.8–20.3ms;
- no route-specific script: neither page adds a chunk of its own (all motion is CSS);
- Cumulative Layout Shift 0 for visitors at every width once the header reserves room for its account link (0.0013–0.0021 at tablet and desktop width before that change); about 0.002 on desktop for a signed-in student, whose name is wider than that room.

## Site header and footer

`src/components/site-navigation.tsx` (client) and `src/components/site-footer.tsx` (server) frame every public page.

- **Header.** From 1024px it holds the full navigation; below that only the logo, the search and the account, and `BottomBar` (`src/components/bottom-bar.tsx`) holds the five sections within thumb reach (#305). The bar is not shown where questions are answered or in the administration (`isFocusRoute`). Its height is `--bottom-bar`, so whatever else sticks to the bottom stands above it. The current page is marked by one indicator that slides between links; "Пробна матура" stays the primary button on wide screens. A signed-in student's links (Профил, Моята история, Админ панел for admins, Изход) live in a small menu behind their name, or behind an icon below 1024px. It closes on Escape (focus returns to its button), on a press outside, and when the page changes.
- **Footer.** A `deep` band with a short description and three link groups. Below 1024px the two groups that the bottom bar already covers are left out.
- **Reduced motion.** Every header and footer transition carries `motion-reduce:transition-none`; nothing in either moves position.
- **Home screen.** `src/app/manifest.ts` lets a phone install the site: it opens in its own window (`standalone`) with its icon and shortcuts to Тестове and Пробна матура. There is no service worker and no offline mode.
- **Tests.** `src/components/site-navigation.test.tsx` covers the current page (including an author page under Литература), the visitor's sign-in link, the profile menu and its closing rules, the admin-only link, and the bottom bar. `tests/browser/student-sign-in.spec.ts` opens the profile menu on desktop before signing out.
