# Public surfaces: page openings, cards, and empty states

> Issues #230 and #295. The shared visual layer of the public pages, so catalogues, the hub, and the exam pages look like one product. Visual rules: [DESIGN.md sections 3, 6, and 10](../../.claude/DESIGN.md). The homepage has its own notes in [home-page.md](home-page.md).

## Where it lives

| File | Owns |
| --- | --- |
| `src/app/public-surfaces.css` | The global classes below, in the `components` cascade layer so Tailwind utilities on the same element still win. Imported by `globals.css`. |
| `src/components/hero-illustration.tsx` | `HeroIllustration`: small line drawings for empty states. |
| `src/components/empty-state.tsx` | `EmptyState`: a drawing, the status message, and links onward, for catalogues with nothing published or nothing found. |

## Page openings

Pages about a work, catalogues, the hub and the about page open with a landscape (`SceneHead`); pages with one task, such
as signing in or starting an exam, lie as a sheet on a landscape (`PaperScene`); `/testove` opens with plain text, because
its choices are pictures already.

## Classes in `public-surfaces.css`

- **`.hero-panel`**: a plain `surface-card` panel that opens a focused step, such as a result.
- **`.stroke-draw`**, **`.stroke-draw-quick`**: SVG strokes with `pathLength="1"` draw themselves once.
- **`SceneCard`** (`src/features/learning/components/learning-card.tsx`): a work or an author as a picture in an arch, with
  the title and one quiet line under it and no box around it. Two in a row on phones, or three with `small`, which
  the catalogues use. Hover raises the picture by `sm` and brings the scene a little closer.
- **`panel-open`**: how menus, sheets and dialogs open ([MOTION.md](../MOTION.md)).
- **`.empty-state`**: a `surface-card` panel with a small drawing.

## Accessibility

- Drawings and meters are `aria-hidden`; every one of them pictures a fact that is also written out.
- Page headings (`h1`) never animate and are in place at first paint.
- Count-up numbers keep the real number as their text; the counting is generated content with empty alternative text.
- Card links keep the global focus ring; the closing band of the homepage switches the ring to white on the primary colour.
- Checked with axe (WCAG 2.1 AA) on every page above, at 1280 and 375px, with reduced motion on and off.
