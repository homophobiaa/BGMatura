# Public surfaces: page openings, cards, and empty states

> Issues #230 and #295. The shared visual layer of the public pages, so catalogues, the hub, and the exam pages look like one product. Visual rules: [DESIGN.md sections 3, 6, and 10](../../.claude/DESIGN.md). The homepage has its own notes in [home-page.md](home-page.md).

## Where it lives

| File | Owns |
| --- | --- |
| `src/app/public-surfaces.css` | The global classes below, in the `components` cascade layer so Tailwind utilities on the same element still win. Imported by `globals.css`. |
| `src/components/page-hero.tsx` | `PageHero`: breadcrumbs, `h1`, lede, facts and actions straight on the paper, without a banner. `heroLinkClass` for shortcut links beside the facts. |
| `src/components/step-list.tsx` | `StepList`: numbered steps in plain text (`/testove`, `/matura`). |
| `src/components/hero-illustration.tsx` | `HeroIllustration`: small line drawings for empty states. |
| `src/components/empty-state.tsx` | `EmptyState`: a drawing, the status message, and links onward, for catalogues with nothing published or nothing found. |
| `src/features/learning/components/catalog-intro.tsx` | `CatalogIntro`: `PageHero` for the catalogues, with heading focus after client navigation. |
| `src/features/exams/components/duration-dial.tsx` | `DurationDial`: an exam's length as the filled arc of a four-hour dial, beside the written duration. |
| `src/components/progress-ring.tsx` | `ProgressRing`: the ring `DurationDial` draws, shared with results, practice summaries and history (#245, [student-flow-surfaces.md](student-flow-surfaces.md)). |

## Page openings

No two kinds of page need to open alike (DESIGN.md section 6). Catalogues and lists open with `PageHero`, plain text on
the paper; pages about a work open with its scene. Counts come from the published-only queries the page already runs, and
a count of 0 is left out, because the empty state below explains it better.

## Classes in `public-surfaces.css`

- **`.hero-panel`**: a plain `surface-card` panel that opens a focused step, such as a result.
- **`.stroke-draw`**, **`.stroke-draw-quick`**: SVG strokes with `pathLength="1"` draw themselves once.
- **`.enter-stagger`**: direct children rise in by `md`, `tight` apart, capped at `max-total`. With reduced motion this is
  a fade of `base` in place.
- **`SceneCard`** (`src/features/learning/components/learning-card.tsx`): a work or an author as a picture in an arch, with
  the title and one quiet line under it and no box around it. Used in the catalogues and on author pages; two in a row on
  phones. Hover raises the picture by `sm` and brings the scene a little closer. Lessons keep `LearningCard`.
- **`.card-lift`**: hover lifts by `xs` and shows an `ink` outline; press settles to 0.98; `.card-arrow` nudges forward.
  With reduced motion only the outline changes.
- **`.empty-state`**: a `surface-card` panel with a small drawing.
- **`.duration-dial-arc`**: the dial's arc fills once within `moderate`.

The scroll reveals used on these pages are in `src/app/scroll-motion.css`; see [MOTION.md](../MOTION.md).

## Accessibility

- Drawings, dials, meters, icon badges, and decorative numbers are `aria-hidden`; every one of them pictures a fact that is also written out.
- Page headings (`h1`) never animate and are in place at first paint. Section headings may slide in as they scroll into view; their text is always in the DOM.
- Count-up numbers keep the real number as their text; the counting is generated content with empty alternative text.
- Card links keep the global focus ring; the closing band of the homepage switches the ring to white on the primary colour.
- Checked with axe (WCAG 2.1 AA) on every page above, at 1280 and 375px, with reduced motion on and off.
