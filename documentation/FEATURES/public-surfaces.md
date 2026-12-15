# Public surfaces: heroes, cards, and empty states

> Issue #230. The shared visual layer of the public pages, so catalogues, the hub, and the exam pages look like one product. Visual rules: [DESIGN.md sections 3, 6, and 10](../../.claude/DESIGN.md). The homepage has its own notes in [home-page.md](home-page.md).

## Where it lives

| File | Owns |
| --- | --- |
| `src/app/public-surfaces.css` | The global classes below, in the `components` cascade layer so Tailwind utilities on the same element still win. Imported by `globals.css`. |
| `src/components/page-hero.tsx` | `PageHero`: breadcrumbs, then a decorated panel with eyebrow, `h1`, lede, fact chips, actions, and a line drawing. `heroLinkClass` for shortcut links beside the facts. |
| `src/components/hero-illustration.tsx` | `HeroIllustration`: decorative line drawings (pages, book, quill, pencil, checklist, clock, letter) on a pale coral disc with a dashed ring. |
| `src/components/empty-state.tsx` | `EmptyState`: a drawing, the status message, and links onward, for catalogues with nothing published or nothing found. |
| `src/features/learning/components/catalog-intro.tsx` | `CatalogIntro`: `PageHero` for the catalogues, with heading focus after client navigation. |
| `src/features/exams/components/duration-dial.tsx` | `DurationDial`: an exam's length as the filled arc of a four-hour dial, beside the written duration. |
| `src/components/progress-ring.tsx` | `ProgressRing`: the ring `DurationDial` draws, shared with results, practice summaries and history (#245, [student-flow-surfaces.md](student-flow-surfaces.md)). |

## Where it is used

| Page | Hero | Cards | Empty state |
| --- | --- | --- | --- |
| `/uchi` | `PageHero` (pages, counts of works and lessons) | Study areas with an icon, numbered starting points | Per area, in words |
| `/literatura`, `/avtori`, `/balgarski-ezik` | `CatalogIntro` (book, quill, pencil; author, genre, topic, and lesson counts) | `LearningCard` and lesson rows lift, with a kind icon | `EmptyState` |
| `/testove` | `CatalogIntro` (checklist; topic count and session size) | Topic cards lift; a ten-segment meter pictures the question count | `EmptyState` |
| `/matura` | `PageHero` (clock) | Exam cards lift and show a `DurationDial` | `EmptyState` |
| `/matura/[examId]` | `.hero-panel` header | A `DurationDial` and a bar of tasks with points against tasks for self-review in the summary; rules with icons | — |
| `/za-proekta` | Unchanged | Section cards gain icons | — |

Counts in heroes come from the same published-only queries the page already runs. A count of 0 is left out; the empty state below explains it better than a „0“ chip.

## Classes in `public-surfaces.css`

- **`.hero-panel`**: the soft band behind a heading: `surface-soft` with pale coral and `surface-strong` washes in the corners and a dotted grid fading towards the text. Text on it keeps AA contrast (axe, every page above).
- **`.stroke-draw`**, **`.stroke-draw-quick`**: SVG strokes with `pathLength="1"` draw themselves once; the disc pops in and the dashed ring turns into place. Showcase pages use `deliberate`, content pages `moderate`.
- **`.enter-stagger`**: direct children rise in by `md`, `tight` apart, capped at `max-total`; `--enter-start` delays the whole sequence. With reduced motion this is a fade of `base` in place.
- **`.card-lift`**: hover lifts by `xs` (beyond DESIGN.md 10.3 rule 6, which allows only colour on hover; the amendment is proposed with #230 and awaits a design decision), press settles to 0.98, the border darkens to `border-control`, and a coral rule grows along the top edge. Inside, `.icon-badge` tilts and `.card-arrow` nudges forward. With reduced motion nothing moves; only the border and the rule's opacity change.
- **`.empty-state`**: dashed `border-control` frame with a coral wash.
- **`.duration-dial-arc`**: the dial's arc fills once within `moderate`.

## Hero motion and scroll reveals (#255)

`PageHero` adds three decorative layers (`.hero-orb-a`, `.hero-orb-b`, `.hero-sheen`) and an animated eyebrow, and whole-number facts use `CountUp`. All of these and the scroll reveals used on these pages (`.reveal-*`, `.section-heading`, `.question-meter`) live in `src/app/scroll-motion.css`; see [MOTION.md](../MOTION.md#scroll-reveals-and-hero-motion-255). `.empty-state` reveals with `.reveal-zoom`. `/tarsene` opens with a `PageHero` and the `search` drawing.

## Accessibility

- Drawings, dials, meters, icon badges, and decorative numbers are `aria-hidden`; every one of them pictures a fact that is also written out.
- Page headings (`h1`) never animate and are in place at first paint. Section headings may slide in as they scroll into view; their text is always in the DOM.
- Count-up numbers keep the real number as their text; the counting is generated content with empty alternative text.
- Card links keep the global focus ring; the closing band of the homepage switches the ring to white on the primary colour.
- Checked with axe (WCAG 2.1 AA) on every page above, at 1280 and 375px, with reduced motion on and off.
