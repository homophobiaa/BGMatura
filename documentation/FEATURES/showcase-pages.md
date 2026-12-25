# Learning hub and about page

> Showcase surfaces (DESIGN.md 10.1) beside the homepage, which is described in [home-page.md](home-page.md). Shared hero panels, card feedback, and empty states: [public-surfaces.md](public-surfaces.md). Motion rules: [DESIGN.md section 10](../../.claude/DESIGN.md#10-motion); tooling: [MOTION.md](../MOTION.md).

## Where it lives

| File | Owns |
| --- | --- |
| `src/app/uchi/page.tsx` | Reads a few published works and language lessons and passes them to the hub. |
| `src/features/learning/components/LearningHub.tsx` | The hub (#305): a landscape, four works as pictures, four lessons as lines of a notebook, and the way into Тестове and Пробна матура. |
| `src/app/za-proekta/page.tsx` | Page metadata; renders the about page. |
| `src/features/about/components/AboutProject.tsx` | The about page (#306): a landscape, the four principles, data handling, and the independence statement. |

## Content

- **/uchi** shows up to four published works (with their author) and four published language lessons, using the same public queries as `/literatura` and `/balgarski-ezik` (`getLiteratureCatalog`, `getLanguageCatalog`), so drafts never appear. With nothing published an area says so instead of showing an empty list. The page is rendered per request (`connection()`), like the catalogues.
- **/za-proekta** states only what `.claude/PROJECT_DIRECTION.md` commits to: free, no registration required, optional sign-in that keeps results, accuracy before volume, explanations after practice answers, no automatic score for written answers, independence from МОН. The privacy paragraph follows [student-privacy.md](student-privacy.md). Change these statements together with the direction.

## Motion

The landscapes live, with the pause button beside them. Nothing else on the two pages moves.

## Type scale and `cn()`

`cn()` in `src/lib/utils.ts` uses tailwind-merge, which by default reads our type scale (`text-display-md`, `text-caption`, …) as text colours and dropped it whenever a colour such as `text-ink` followed in the same call. `cn()` now knows the type scale (DESIGN.md section 4); `src/lib/utils.test.ts` covers it. This also restores sizes that were silently lost elsewhere, for example the homepage's caption above the title.

## Site header and footer

`src/components/site-navigation.tsx` (client) and `src/components/site-footer.tsx` (server) frame every public page.

- **Header.** From 1024px it holds the full navigation; below that only the logo, the search and the account, and `BottomBar` (`src/components/bottom-bar.tsx`) holds the five sections within thumb reach (#305). The bar is not shown where questions are answered or in the administration (`isFocusRoute`). Its height is `--bottom-bar`, so whatever else sticks to the bottom stands above it. The current page is marked by one indicator that slides between links; "Пробна матура" stays the primary button on wide screens. A signed-in student's links (Профил, Моята история, Админ панел for admins, Изход) live in a small menu behind their name, or behind an icon below 1024px. It closes on Escape (focus returns to its button), on a press outside, and when the page changes.
- **Footer.** A `deep` band with a short description and three link groups. Below 1024px the two groups that the bottom bar already covers are left out.
- **Reduced motion.** Every header and footer transition carries `motion-reduce:transition-none`; nothing in either moves position.
- **Home screen.** `src/app/manifest.ts` lets a phone install the site: it opens in its own window (`standalone`) with its icon and shortcuts to Тестове and Пробна матура. There is no service worker and no offline mode.
- **Tests.** `src/components/site-navigation.test.tsx` covers the current page (including an author page under Литература), the visitor's sign-in link, the profile menu and its closing rules, the admin-only link, and the bottom bar. `tests/browser/student-sign-in.spec.ts` opens the profile menu on desktop before signing out.
