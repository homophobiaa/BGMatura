# Learning hub and about page

> Showcase surfaces (DESIGN.md 10.1) beside the homepage, which is described in [home-page.md](home-page.md). Shared hero panels, card feedback, and empty states: [public-surfaces.md](public-surfaces.md). Motion rules: [DESIGN.md section 10](../../.claude/DESIGN.md#10-motion); tooling: [MOTION.md](../MOTION.md).

## Where it lives

| File | Owns |
| --- | --- |
| `src/app/uchi/page.tsx` | Reads a few published works and language lessons and passes them to the hub. |
| `src/features/learning/components/LearningHub.tsx` | The hub: the Литература and Български език areas with their starting points, and the path from studying into Тестове and Пробна матура. |
| `src/features/learning/components/learning-hub.module.css` | Hub layout and its scroll-driven motion. |
| `src/app/za-proekta/page.tsx` | Page metadata; renders the about page. |
| `src/features/about/components/AboutProject.tsx` | The about page: introduction, principles with an index, what the student finds, data handling, and the independence statement. |
| `src/features/about/components/about.module.css` | About layout and its scroll-driven motion. |

## Content

- **/uchi** shows up to four published works (with their author) and four published language lessons, using the same public queries as `/literatura` and `/balgarski-ezik` (`getLiteratureCatalog`, `getLanguageCatalog`), so drafts never appear; the hero counts all published works and lessons (#230). With nothing published an area says so instead of showing an empty list, and the hero leaves out a count of 0. The page is rendered per request (`connection()`), like the catalogues.
- **/za-proekta** states only what `.claude/PROJECT_DIRECTION.md` commits to: free, no registration required, optional sign-in that keeps results, accuracy before volume, explanations after practice answers, no automatic score for written answers, independence from МОН. The privacy paragraph follows [student-privacy.md](student-privacy.md). Change these statements together with the direction.

## Motion

Everything is CSS, keyed to view timelines (`animation-timeline: view()`), inside `@media (prefers-reduced-motion: no-preference)` and `@supports (animation-timeline: view())`. Outside that guard, and without support, the pages are the finished static layout. Nothing is pinned and scrolling is never intercepted. The main headings are never animated.

| Page | What moves while scrolling |
| --- | --- |
| /uchi | The hero's drawing draws itself and its counts rise in on load (#230). The two study areas rise in one after the other; the large decorative letters („ and Ъ, pale coral behind the heading only) drift slower than the page; the line joining the three steps after a lesson is drawn and the steps (with an icon each) rise in. Hovering or focusing an area draws a coral rule along its top edge; hovering a starting point nudges its arrow. |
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

- **Header.** The full navigation shows from 1024px; below that, "Меню" opens a panel under the header with the destinations, then the account links. The current page and hover are marked by a bar under the label that grows from the left; "Пробна матура" stays the primary button. A signed-in student's links (Профил, Моята история, Администрация for admins, Изход) live in a small menu behind their name on desktop. Both popups close on Escape (focus returns to their button), on a press outside, and when the page changes. Popups fade in with CSS `@starting-style`. The header is not sticky; that was decided while the homepage pinned its storyboard stages under the top of the viewport (#183), which it no longer does (#230).
- **Footer.** A coral rule fading in along its top edge, a short description with three short promises, and three link groups (Учи, Упражнявай, Проектът including Поверителност and Вход за редактори), each a labelled `nav`, then the independence statement and an "Нагоре" link to `#main-content`. Underlines are always present and only change colour on hover.
- **Reduced motion.** Every header and footer transition carries `motion-reduce:transition-none`; nothing in either moves position.
- **Tests.** `src/components/site-navigation.test.tsx` covers the current page (including an author page under Литература), the visitor's sign-in link, the profile menu and its closing rules, the admin-only link, and the phone menu. `tests/browser/student-sign-in.spec.ts` opens the profile menu on desktop before signing out.
