# Licences and attribution

## This project

BG Matura is licensed under the GNU General Public License v3.0; the full text is in [`LICENSE`](../LICENSE).

## Fonts

The fonts are loaded with `next/font/google` (`src/app/layout.tsx`) and served from the site itself, so readers'
browsers never contact Google for them. All are under the SIL Open Font License 1.1, whose texts ship with the site
in [`public/fonts/licenses/`](../public/fonts/licenses/).

| Font | Used for | Licence |
| --- | --- | --- |
| Alegreya | Headings and reading text | [OFL 1.1](../public/fonts/licenses/Alegreya-OFL.txt) |
| Sofia Sans | Interface and body text | [OFL 1.1](../public/fonts/licenses/SofiaSans-OFL.txt) |
| Shantell Sans | A few handwritten words | [OFL 1.1](../public/fonts/licenses/ShantellSans-OFL.txt) |

## Artwork

The logo, the icons made from it and the share image (`src/app/icon.svg`, `src/app/apple-icon.png`,
`src/app/opengraph-image.png`, `public/icon-*.png`) are original drawings made for this project.

The pictures of the works and themes (`public/scenes/`) are original too, drawn by the code in
`src/features/scenes/drawing/`. No photographs, stock pictures or portraits are used. What each one is based on is
listed in [work scenes](FEATURES/work-scenes.md).

The moving pictures in the README (`documentation/media/`) are recordings of the site with the starter content, made by
`npm run readme:media`.

## Runtime dependencies

The packages in `dependencies` (`package.json`), as installed on 2026-12-16. Development-only tools (testing,
linting, Prisma CLI) are not shipped. All are permissive licences compatible with GPL-3.0. Check again after a
dependency upgrade, for example with `npm ls --omit=dev` and each package's `package.json`.

| Package | Version | Licence |
| --- | --- | --- |
| next, @next/env | 16.5.1 | MIT |
| react, react-dom | 19.3.1 | MIT |
| better-auth, @better-auth/prisma-adapter | 1.7.15 | MIT |
| @prisma/client, @prisma/adapter-pg | 7.10.1 | Apache-2.0 |
| pg | 8.23.1 | MIT |
| zod | 4.6.7 | MIT |
| lucide-react (icons) | 1.67.0 | ISC |
| @radix-ui/react-slot | 1.5.0 | MIT |
| class-variance-authority | 0.7.1 | Apache-2.0 |
| clsx | 2.1.1 | MIT |
| tailwind-merge | 3.7.0 | MIT |
| server-only | 0.0.1 | MIT |

## Educational content

- The starter content (`prisma/starter-content/`, see [starter content](FEATURES/starter-content.md)) is drafted for
  the development phase and has not been editorially reviewed. Summaries, explanations and questions are written for
  this project; they are not copied from textbooks or past exam papers.
- Quotations from literary works and usage rights for any material used at launch are tracked in #272. Until that is
  done, no launch content is treated as cleared.
- Demo records (`[ДЕМО]`, `prisma/demo-content.ts`) are invented examples for development only.
