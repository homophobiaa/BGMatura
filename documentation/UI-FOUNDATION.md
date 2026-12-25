# Shared visual foundation

The approved values come from [.claude/DESIGN.md](../.claude/DESIGN.md).
`src/app/globals.css` owns the CSS custom properties and Tailwind 4 theme;
components use semantic utilities such as `bg-surface-card`, `text-body`,
`border-border-control`, and `rounded-md` instead of inline colour values.

## Colour, spacing, and shape

Use `canvas` for the page, `surface-soft` for quiet sections, `surface-card` for
panels, and `surface-strong` for selected surfaces. Headings use `ink`, running
text uses `body`, and secondary text uses `muted`. `pending` aliases `muted`.
Feedback tokens still require a text label and suitable icon; colour alone is
insufficient. Feedback controls belong to issue #16.

`primary` is the accessible action/focus colour; `primary-active` is its pressed
or hover state. Use `on-primary` for text on those backgrounds. Never use
`coral-decorative` for meaningful text or controls, `hairline` as the sole control
boundary, or `primary` text on `surface-strong`.

The spacing base is 4px: Tailwind steps 1, 2, 3, 4, 6, 8, 12, and 16 provide the
approved 4, 8, 12, 16, 24, 32, 48, and 64px rhythm. Radius utilities `rounded-sm`,
`rounded-md`, `rounded-lg`, and `rounded-pill` provide 6, 8, 12, and 9999px.
All keyboard-focusable elements inherit a 2px primary outline with 2px offset.

The introduction uses these shared colours and spacing. Full controls and
navigation remain separate features.

## Motion

Durations, easings, staggers, distances, and springs are tokens in `globals.css`
with a typed copy in `src/lib/motion.ts`; scripts check reduced motion only through
`src/lib/reduced-motion.ts`. The rules are in DESIGN.md section 10 and the tooling
decision and measuring method in [MOTION.md](MOTION.md).

Verification for #14: `npm run check` passed (lint, strict types, 53 unit tests,
production build). Chromium checks against the production server at 320, 390,
768, and 1280px found no horizontal overflow and confirmed the canvas/body
colours, 16px mobile gutter, and keyboard outline. A temporary button probe
verified the 2px/2px focus ring and 8px radius without adding a demo route.
WCAG relative-luminance calculations confirmed all approved text colours on
canvas/soft/card at 4.5:1 or higher (the lowest was primary/card at 4.85:1), white
text on both primary states at 4.5:1 or higher, and the control border on canvas
at 3:1 or higher. These checks do not certify future colour combinations.

## Bulgarian typography

`src/app/layout.tsx` loads Alegreya, Sofia Sans and Shantell Sans through `next/font/google` with Latin and Cyrillic
subsets and `display: swap`. Next.js fetches them at build time and serves them from the site, so students' browsers
make no requests to Google; builds need access to Google's font addresses. The root keeps `lang="bg"`, which gives the
Bulgarian letter forms. Licence texts are in `public/fonts/licenses/`.

| Utility | Font | Use |
| --- | --- | --- |
| `font-serif` | Alegreya | Headings and reading text |
| `font-sans` (default) | Sofia Sans | Interface and body text |
| `font-hand` | Shantell Sans, one weight, not preloaded | A few handwritten words with `text-note` |

CSS files use the matching `--font-reading`, `--font-interface` and `--font-handwriting`. Digits are always lining
(`font-feature-settings: "lnum"` on `body`). Use the named type utilities (`text-display-hero` to `text-note`); their
values are in `globals.css` and the scale in DESIGN.md section 4. A new type token must also be added to the list in
`src/lib/utils.ts`, or tailwind-merge takes it for a colour.

## Form controls

`src/app/controls.css` draws drop-downs, checkboxes and radio buttons in the site's style. They are still the browser's
own elements, so the keyboard, screen readers, forms without JavaScript and a phone's own list keep working.

- Use `Select` (`src/components/ui/select.tsx`) instead of a bare `<select>`. Browsers that support
  `appearance: base-select` also show the open list in our style; the others show their own list.
- Checkboxes and radio buttons need no class: a pen tick or dot marks the choice.
- In high-contrast mode the browser draws all of them.

## Logo and name

The logo is a sun rising over an open book, seen through the arched window that also frames the scenes of the works.

- **Name:** `src/lib/brand.ts`. Page titles contain only their own title; `src/app/layout.tsx` adds the name.
- **Drawing:** `src/app/icon.svg` (the favicon) and `src/components/brand-mark.tsx` (header and footer). A unit test
  keeps them identical.
- **Image files:** `npm run brand:images` redraws the phone icons and the share image (`src/app/opengraph-image.png`)
  after the logo or the name changes. The text beside the share image is `src/app/opengraph-image.alt.txt`.
- **Share previews** need `SITE_URL`, because other sites load the image by its full address.
