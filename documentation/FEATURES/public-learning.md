# Public learning pages

The public learning implementation covers #16–20 and #44–53, using the structured
content format and lesson model from #26/#30. Editorial CRUD/publishing remains
separate work; this slice never seeds or publishes educational material.

## Boundaries and data flow

`public page -> server-only published query -> selected study fields -> safe renderer`

- `literature/server/catalog.ts` lists published works and published author/genre
  facets. `authors.ts` and `works.ts` own direct public reading. A published work
  may remain visible after its author is unpublished, but its author's name/link
  disappear. Missing relations during concurrent deletion also produce no link.
- `language/server/published-lessons.ts` walks published language-topic ancestry
  from roots, excluding descendants of drafts. `lessons.ts` validates stored
  documents and requires a visible topic. The catalog omits content bodies and
  edit metadata. Malformed documents are unavailable even if SQL bypassed editors.
- No public query exposes draft previews, writes, admin notes, or grading keys.
  Publication status already exists in the schema; authenticated publication
  actions (#41) are still a separate dependency for editors.
- Reads occur per request (`connection()`), with no cross-request publication
  cache. `page-reading.ts` uses React `cache` to share each public reading between
  its metadata and page during the same request. Database availability is required
  for learning pages; the homepage and project/development information are static.

## Safe rendering

The existing [version-1 block contract](learning-content.md) is unchanged.
`src/components/learning-content.tsx` maps its headings, inline text/links, lists,
examples, and attributed quotations to semantic React elements. Unknown formats,
empty public documents, and unsafe links fail closed. Raw HTML is never executed.
Existing author/work strings stay plain text; `StudyText` renders them as text
with preserved line breaks, without imposing the block editor's text limits.
Reading width is at most 70ch, with long-word wrapping and Bulgarian typography.

## Routes, navigation, and search

| Route | Behavior |
| --- | --- |
| `/`, `/uchi` | Bulgarian preparation choices and learning hub |
| `/literatura` | Published works by theme under 11th and 12th grade; search and filters that answer at once (see "The catalogues") |
| `/literatura/[slug]` | Author, genre, summary, themes, applicable characters, ideas, interpretation |
| `/avtori` | Published authors as one alphabetical grid of pictures, with their published-work count; `?izgled=karta` shows the author–work map and `?izgled=hronologiya` the timeline |
| `/avtori/[slug]` | Published author context and available published works |
| `/balgarski-ezik` | Published language-topic hierarchy and lesson links |
| `/balgarski-ezik/[slug]` | Validated lesson blocks with topic/return links |
| `/tarsene?q=` | Site-wide search over published authors, works and lessons, grouped by kind with highlighted matches (#237) |
| `/za-proekta` | Free anonymous access and honest written-response assessment |
| `/testove`, `/matura` | Explicit development-status entry pages; session engines are unfinished |

Literature GET filters use `q`, `class` (11 or 12), `topic` (slug), `author` (slug), and `genre`. Values are bounded,
trimmed, and NFC-normalized; repeated parameters become empty. Search folds public
titles and visible author names with Bulgarian Unicode lowercase in Node because
PostgreSQL C-collation ILIKE does not fold Cyrillic. This scans the small MVP
catalog; introduce indexed locale-aware search/pagination when size warrants it,
retaining the Cyrillic behavior tests.

Site-wide search (`/tarsene`, #237) follows the same approach: `searchPublishedContent`
(`src/features/search/server/search.ts`) reads published authors, works (author named only when published)
and lessons whose topic is published, and `searchDocuments` (`src/features/search/matching.ts`) folds case
with Bulgarian rules, requires every query word, and ranks title-prefix over title over other fields
(context, summary, themes, characters). Queries are 2–100 characters. The search button in the header, on every
width, and Ctrl+K (Cmd+K) open the same search in a dialog over the current page (#304):

- `search-dialog.tsx` is the button and the dialog. The button is a link to `/tarsene`, so it works without JavaScript.
- `live-search.tsx` is the field with its results, used by the dialog and by `/tarsene`. It asks `GET /api/search?q=` after a
  short pause in typing and keeps the last results until new ones arrive. It is also a GET form, so Enter opens an address
  that can be shared, and the server renders the same results. The page is `noindex`.
- `search-results.tsx` groups the results by kind and marks the words that were found.

Breadcrumbs never invent draft/missing relations. Work pages link their available
author and literature catalog; there is no work/topic relation in this schema.
Lessons link the visible topic's catalog anchor. Optional empty literary sections
are omitted. Unknown and unpublished slugs resolve to the same missing view.

The shared public shell includes current-location markers, skip-to-content,
44px controls, a bar with the sections on phones, and useful footer links.
Buttons/inputs follow shadcn/ui composition with Radix Slot for link buttons;
Lucide feedback icons supplement text. `src/lib/utils.ts` contains only the
conventional class-merging helper `cn`. Native disabled/busy buttons cannot fire;
use `asChild` only for enabled navigation links. Future admin routes need their
own route-group shell rather than reusing public navigation.

## Page design and transitions

`/literatura`, `/avtori` and the pages of a work or an author open with `SceneHead`; the language
pages with `CatalogIntro` and `DetailHeader`. These live in `src/features/learning/components/`.
Bulgarian count phrases are in `src/features/learning/catalog-text.ts`.

### The catalogues (#297)

- **Four views, one row of links** (`LiteratureViews`): works, authors, the author–work map and the timeline.
- **Works by theme.** With nothing searched, `/literatura` follows the programme: 11th and 12th grade, then the themes
  in their order (`src/features/topics/school-year.ts`), then works without a theme. A theme is as wide as its works, up
  to three. A search, an author or a genre gives one alphabetical list instead.
- **The landscape follows the choice.** A theme or a school year brings its own scene to the top of the page.
- **Results at once.** `LiteratureFilters` replaces the address on every choice, and 250 ms after the last letter; the
  server answers with the new page. So a selection can be shared or reloaded, and there is no second search in the
  browser. Letters typed while an answer is on its way are kept. The number of results is a live region.
- **Without JavaScript** the same form is sent with a button. On a phone „Още филтри“ opens the theme, author and
  genre in a sheet from the bottom (a native popover, so it needs no JavaScript); from 768px they stand on the page.
- The map and the timeline show each work's picture as a still image: dozens of living ones would be too many.

**Shared-element transitions (#184).** A card's surface and title morph into the detail
header through React's `<ViewTransition>` (`SharedElement`), which Next.js runs for `<Link>`
navigations. Names come from `learningTransitionName(kind, slug, part)`, so each is unique on a
page: `/literatura` names only works (an author can appear on several cards), `/avtori` names
authors, author pages name their works, and the language catalog names lessons. The morph only
pairs when the next page renders in the same commit as the click, so these links use
`prefetch={true}` (a full prefetch of the detail page, including its JavaScript, when the card
enters the viewport; acceptable for the MVP catalog size, revisit with pagination). Without a
completed prefetch, without View Transitions support, and on browser back/forward (React skips
view transitions for history traversal to keep scroll restoration), the navigation is simply
instant. The in-page back links („Към всички произведения“, „Всички автори“, „Всички теми“)
reverse the morph. With reduced motion the morph becomes a crossfade of `base` in place.

After a client navigation, `FocusHeadingOnNavigation` moves focus to the new page's `<h1>`
(Next.js already announces the new title); on the first page the browser loads, focus is left
alone so the skip link stays first. On detail pages, the blocks after the header rise into
place in a short sequence (`.learning-reveal`, search results only); catalog cards use a scroll-scrubbed entry
(`.learning-scroll-reveal`). Both live in `src/app/learning-motion.css`, animate only
`opacity` and `translate`, and leave the finished markup without JavaScript, without support,
or with reduced motion. These routes deliberately have no segment `loading.tsx`: a segment
boundary streams the page behind a fallback that only JavaScript can swap out, so without
JavaScript the reader saw the skeleton instead of the text. The root loading message applies.

Verified with Playwright Chromium against a production build: the surface and title groups
pair on catalog → detail and on the back links, focus lands on the heading, reduced motion
removes the group animation, 0 layout shift, and about 0.7 KB of added route JavaScript.

## Reading pages: progress (#186)

### Pages of works and authors (#298)

| Part | Where |
| --- | --- |
| Head: landscape, hill, title | `src/features/learning/components/scene-head.tsx`; the picture is the work's `panorama-` scene ([work-scenes.md](work-scenes.md)) |
| Text, contents, practice card, lists | `src/features/learning/components/study-layout.tsx` |
| Styles | `src/app/study-pages.css` |
| Related works: the same author's, then the same theme's, four at most | `listRelatedWorks` in `src/features/literature/server/catalog.ts` |
| Practice on this work, or on all works of an author | `StartPracticeButton` with `workIds`; shown only when `readPracticeCatalog` finds usable questions |

The practice card is rendered twice and one copy is hidden by CSS: beside the text on wide screens, after it on phones. The
text has no scroll animation. Contents, progress bar and back to top are the shared ones below.

### Bulgarian language: topics and lessons (#299)

`/balgarski-ezik` shows every main topic as a page of a notebook with its lessons as lines (`TopicSheets`). A subtopic is
named only when its single lesson does not already contain its name (`lessonNamesTopic` in
`src/features/language/lesson-order.ts`), and every topic keeps its `#tema-…` anchor. A lesson has the same parts as the
page of a work: `SceneHead` with the `wide-language` landscape, `StudyLayout` and the practice card, and ends with the
next lesson in reading order. Its text never moves. Rules, comparisons and small exercises are blocks of the content
format ([learning-content.md](learning-content.md)).

### Contents and progress

- **Table of contents** (`ReadingProgress`): one link per chapter (lesson level-2 headings, whose
  ids `razdel-<block index>` come from `LearningContent`'s `headingIdPrefix` and
  `learningContentChapters`; the fixed sections of a work page), plus the practice section. It
  comes before the text in the DOM, sits in a sticky side column from 1024px, and marks the
  chapter being read with `aria-current="location"` (a passive, frame-throttled scroll listener).
  Shown for two or more chapters; it works without JavaScript. From 1024px it sticks below the site
  header (`self-start`, so the sticky column has room to move). One coral marker on its left rule
  slides to the current chapter by transform, on the calm spring (#256).
- **Back to top** (`BackToTop`, `src/components/back-to-top.tsx`): a round button in the bottom
  corner on reading pages, author pages, and catalogs. It appears once the reader is more than a
  screen down, is `inert` while hidden, scrolls to the top, and moves focus to the page heading.
- **Progress bar**: a 4px bar fixed to the top of the viewport, filled by a CSS scroll-driven
  animation on the article's view timeline (`contain` range), with a tick where each chapter
  begins (measured by the script, re-measured on resize). It is decorative (`aria-hidden`) and
  is not shown without scroll-timeline support or with reduced motion.
Verified with Playwright Chromium on a production build (390×420 viewport): the bar fills 0→1 across the article, the
current chapter follows the scroll, CLS 0, and frame times median 16.6ms / max 18.6ms without
CPU throttling (headless). All learning client components share one 4.0 KB gzip chunk.

### Reading blocks (#255)

On public pages the blocks of `LearningContent` are revealed by scroll scrubs that finish in the lower part of the viewport. Paragraphs rise, list items slide in, example boxes zoom, quotes come into focus with a growing coral rule, and `h2` gets a drawn coral rule. The editors' preview uses the same component and stays still (`data-motion-tier="focus"`).

## Author–work map (#185)

`/avtori?izgled=karta` (`AuthorWorkMap` in `src/features/literature/components/`, data from
`listAuthorWorkConnections`) shows each published author as a node with curves to their
published works. The markup is an ordered list of authors, each with a labelled list of work
links, so keyboard and screen reader users get the same information; the curves are
decorative SVG whose paths are computed on the server from fixed-height work nodes
(`connectionPath`). On screens from 640px the curves draw with the scroll (a `clip-path` scrub
on the row's view timeline) and the work nodes follow; phones get an indented list with a
branch line. With reduced motion or without support the finished drawing is shown. It is pure
CSS: no added JavaScript, and each row animates independently, so many authors stay cheap.

The map stays alphabetical. Time order is the timeline's job, below.

## Literature timeline (#185)

`/avtori?izgled=hronologiya` (`LiteratureTimeline` in `src/features/literature/components/`, data from
`listTimelineWorks`, grouping in `src/features/literature/timeline.ts`) places published works on a
vertical line by year, grouped into decades ("1880-те"). Each entry shows the year, genre, a link to
the work and, when the author is published, a link to the author with their lifespan ("1850–1921").

- **Only reviewed years.** Works without a `year` are not placed. A note under the timeline counts them
  and links to all works. Editors fill the years in the author and work editors; the fields are optional
  and explained there. See DATABASE.md for the constraints.
- **Same public boundary as the work page.** A published work by a draft author is listed, but its
  author is not named or linked.
- **Motion.** The spine grows from the top as the timeline scrolls into view (a scale scrub on a named
  view timeline, from `entry 0%` to `exit 0%`, so its tip follows the bottom of the screen and the line
  is complete once the last entry is in view), and entries reuse the card reveal. Decade labels slide
  in (#255, `src/app/scroll-motion.css`). Years briefly
  counted up from the start of their decade. That was removed in #256: a counter animates a custom
  property on the main thread, and dozens of them pushed a long timeline to 75 ms p95 against a
  31 ms motion-free baseline. CSS only, no JavaScript. With reduced motion or without support the
  line is simply drawn.
- **Reading order.** The markup is an ordered list in time order with decade headings, readable
  without CSS or JavaScript.

The author page shows the lifespan next to "Автор", and work pages and author work cards show the year.

## Metadata and recovery

Learning pages generate Bulgarian titles/descriptions from published data only.
Set **`SITE_URL`** to the actual application origin before building/deploying to
emit absolute canonical URLs. It accepts HTTP(S) origins without credentials,
path/query/fragment. It is intentionally optional for database-free local/CI
builds: when absent, no canonical is emitted rather than inventing a production
domain. Test runs explicitly use their loopback server origin. Filtered catalogs
canonicalize to the unfiltered catalog. Missing content has no canonical and is
marked noindex, with no draft title/description leakage.

There is no root `loading.tsx` (it hid the homepage without JavaScript, see
[home-page.md](home-page.md)); `error.tsx` offers retry/navigation without
rendering or logging raw error values. This Next.js release supplies `retry`, not
the older `reset` prop. `global-error.tsx` handles root-layout failures. Unknown
routes return HTTP 404; streaming dynamic pages may send HTTP 200 before a later
not-found result. The framework still supplies the missing view/noindex signal;
publication checks always happen in the server query.

## Verification

Unit tests cover HTML escaping, unsafe links/formats, metadata configuration,
filter parsing, and control states. Real PostgreSQL tests cover published-only
projections, ancestor unpublication, malformed stored blocks, and Cyrillic search
and facets, in addition to the reused lesson constraints. Browser tests use
UUID-scoped synthetic records and remove only those records, child links first.
Desktop/mobile/tablet Chromium exercises the production build: navigation,
filter URLs, author/work/topic/lesson links, draft slugs, metadata, semantic blocks,
keyboard access, and long text without overflow. Temporary local QA also exercises
loading, database failure/retry, empty catalogs, and visual layouts.
