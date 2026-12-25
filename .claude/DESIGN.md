# BG Matura — Design Direction

> Purpose: Visual and UX rules for BG Matura. `.claude/PROJECT_DIRECTION.md` decides **what** is built; this file decides **how it looks and feels**.
>
> Origin: An earlier version of this file was a description of the Claude.com marketing site. Issue #2 adapted it into BG Matura's own identity. Everything that belongs to Claude or Anthropic (logos, wordmarks, licensed fonts, product mockups, marketing components) is removed and must not be used.
>
> Direction: On 2026-12-25 the owner chose from working prototypes (#292): **illustrated landscapes** as the base, with **notebook** elements for studying and above all for questions. A third direction, bold posters, was rejected as too much. This replaces the earlier plain cream "study book". The code follows in #293–#307; until an issue lands, its pages still show the old look.

## 1. Identity

BG Matura takes the student into the world of the works, then hands them a notebook. Drawn Bulgarian landscapes open the pages; highlighter, handwritten notes and pen marks carry the studying. It is not a school portal, not a gamified app, and not an AI product.

- **Name and wordmark:** "BG Matura" set in the display serif (section 4) in `ink`, or in `on-deep` over dark scenes. The logo is designed in #293 and must be original.
- **Voice:** plain, encouraging Bulgarian. Short sentences. Address the student directly („Започни теста“, not „Тестът може да бъде започнат“).
- **Mood:** warm, literary and alive. The art may be rich; the text beside it stays plain and easy to read. Where a student reads, practises, or takes an exam, everything calms down and only explains what changed.

### Not allowed

These belong to Anthropic and must never appear in BG Matura code, assets, or copy:

- The Anthropic radial "spike" mark, the Claude or Anthropic wordmarks, or anything imitating them.
- Copernicus, StyreneB, Tiempos, or Söhne fonts (licensed typefaces).
- Claude marketing components: product/code mockup cards, model-comparison cards, pricing tiers, connector tiles, "Try Claude" bands, cookie card styling copied from claude.com.
- Text or metadata that suggests BG Matura is affiliated with Anthropic or Claude.

## 2. Navigation wording (Bulgarian)

Main navigation, in this order. These labels follow `.claude/PROJECT_DIRECTION.md` §8 and §10.

| Label | Destination | Notes |
| --- | --- | --- |
| **Учи** | Learning hub | Leads to **Литература** (authors and works) and **Български език** (lessons). |
| **Тестове** | Topic-based practice | Interactive questions with explanations. |
| **Пробна матура** | Timed exam simulation | Visually emphasised as the primary action in the header (primary button style). |

Other fixed wording:

| Context | Text |
| --- | --- |
| Admin area link (admins only) | Администрация |
| Student sign-in action (signed out) | Вход |
| Profile menu items (signed in) | Моята история · Изход |
| Saved-progress prompt after a result | Запази прогреса |
| Delete account and data | Изтрий профила и данните ми |
| Exam timer label | Оставащо време |
| Submit exam | Предай матурата |
| Result states | Вярно · Грешно · Частично вярно · За самооценка |
| Empty search | Няма намерени резултати |
| Generic error | Нещо се обърка. Опитай отново. |

Navigation wording can change only through an explicit decision recorded here.

## 3. Colours

All text/background pairs below were checked against WCAG 2.2 AA. Ratios are listed so a future change can be re-checked. Never inline hex values in components; use the tokens. Colours inside an illustration are part of the drawing and are exempt.

### Surfaces

| Token | Hex | Use |
| --- | --- | --- |
| `canvas` | #fffdf9 | Default page background; the paper of the notebook. |
| `surface-soft` | #fff5ee | Soft section bands, the page behind a question. |
| `surface-card` | #fbeadf | Cards, chips. |
| `surface-strong` | #f7dccd | Selected tab, selected row. |
| `deep` | #123b3b | Dark bands, the footer, calls to action. The ground colour of the landscapes. |
| `hairline` | #ecdcd0 | Decorative dividers. Not enough contrast to mark an interactive boundary on its own. |
| `border-control` | #6b7a78 | Borders of inputs, checkboxes, radio buttons, answer circles (4.42:1 on `canvas`, 3.43:1 on `surface-strong`). |

### Text

| Token | Hex | Contrast on `canvas` / `surface-card` | Use |
| --- | --- | --- | --- |
| `ink` | #17302f | 13.8 / 12.0 | Headings, primary text, the outline of the notebook page. |
| `body` | #2f4645 | 9.9 / 8.6 | Running text, lesson content. |
| `muted` | #4f605e | 6.5 / 5.7 | Secondary text, captions, breadcrumbs, metadata. |
| `on-primary` | #ffffff | 6.1 on `primary` | Text on primary buttons. |
| `on-deep` | #fbeee4 | 10.8 on `deep` | Text on dark bands and night scenes. |

There is no lighter "fine print" grey: every piece of text must meet 4.5:1.

### Accent and pens

| Token | Hex | Contrast | Use |
| --- | --- | --- | --- |
| `primary` | #b3304c | 6.0 on `canvas`, 5.2 on `surface-card`, 4.7 on `surface-strong` | Primary buttons, links, active navigation item. The roof red of the villages. |
| `primary-active` | #8f2139 | 8.6 with white text | Pressed/hover state of primary buttons and links. |
| `pen` | #2b47b8 | 7.7 on `canvas` | Blue pen: the circle around a chosen answer, handwritten notes, the focus ring. |
| `hill` | #1f5a55 | 7.8 on `canvas` | Secondary accents and icons. |
| `rose-decorative` | #e2788a | 2.8 on `canvas` | Large decorative shapes only. **Never for text, icons that carry meaning, or control borders.** |

`primary` and `pen` do not reach 3:1 on `deep`; on dark surfaces text, links and focus rings use `on-deep`.

### Highlighters

Behind text only, never as text. `ink` on all three is at least 9.6:1.

| Token | Hex | Use |
| --- | --- | --- |
| `highlight` | #ffe07a | Key phrases in study text and headings. |
| `highlight-rose` | #ffc9c4 | A second kind of key phrase, for example causes or conflicts. |
| `highlight-green` | #c5ecc9 | The correct answer after checking. Reserved for that. |

### Feedback

| Token | Hex | Contrast on `canvas` / `surface-card` | Use |
| --- | --- | --- | --- |
| `success` | #1c6b45 | 6.4 / 5.5 | Correct answer. |
| `error` | #a52a2a | 7.0 / 6.1 | Wrong answer, validation error. |
| `warning` | #7a5200 | 6.8 / 5.9 | Last minutes of the exam timer, unsaved changes. |
| `pending` | uses `muted` | 6.5 / 5.7 | Ungraded / self-review responses. |

Colour is never the only signal. Each feedback state also has an icon or pen mark and a text label from section 2.

## 4. Typography

All three fonts are free (SIL Open Font License), available through `next/font/google`, and have full **Cyrillic** support, which BG Matura requires.

| Role | Font | Fallback |
| --- | --- | --- |
| Display (h1–h3, wordmark) and long-form reading text | **Alegreya** | Georgia, "Times New Roman", serif |
| Body, UI, navigation | **Sofia Sans** | system-ui, -apple-system, "Segoe UI", Roboto, sans-serif |
| Handwriting | **Shantell Sans** | `cursive` |

Sofia Sans and Shantell Sans draw the Bulgarian letter forms when the page is `lang="bg"`. Shantell Sans was chosen over more slanted scripts because its letters stay separate and easy to read.

Handwriting is for a few words at a time: „Въпрос 2 от 10“, „Вярно“, a margin note. Never for questions, answers, controls, or running text, and never under 18px.

### Scale

| Token | Size (desktop / mobile) | Weight | Line height | Use |
| --- | --- | --- | --- | --- |
| `display-hero` | 84 / 42px | 800 | 1.05 | The heading over a landscape. |
| `display-xl` | 52 / 36px | 800 | 1.1 | Page headings without a landscape. |
| `display-lg` | 40 / 30px | 800 | 1.15 | Section headings. |
| `display-md` | 28 / 24px | 700 | 1.2 | Smaller headings, the text of a question. |
| `title` | 20 / 18px | 700 | 1.35 | Card titles. |
| `body-lg` | 18px | 400 | 1.65 | Long-form lesson and literature text. |
| `body` | 16px | 400 | 1.55 | Default text. Never smaller for running text. |
| `label` | 16px | 600 | 1.4 | Buttons, navigation, form labels, badges. |
| `caption` | 15px | 400 | 1.4 | Metadata. No text smaller than 14px. |
| `note` | 21 / 20px | 600 | 1.3 | Handwriting. |

Display headings are heavy, with slight negative tracking (-0.01em) and balanced lines (`text-wrap: balance`). Do not use all-caps for Cyrillic labels; it hurts readability.

## 5. Layout and spacing

- Base unit 4px. Tokens: 4, 8, 12, 16, 24, 32, 48, 64px.
- Space between major page sections: 64px desktop, 48px mobile.
- Card padding: 24px desktop, 16px mobile.
- Reading width for lesson and literature text: at most ~70 characters (`max-w-prose`).
- Page container: max 1200px, centred, 16px side gutter on mobile.

| Breakpoint | Width | Behaviour |
| --- | --- | --- |
| Mobile | < 768px | The main sections stand in a bar at the bottom, also on tablets below 1024px; cards in one column. |
| Tablet | 768–1024px | Two-column card grids. |
| Desktop | ≥ 1024px | Full horizontal navigation; exam layout shows the question navigator beside the question. |

## 6. Shapes and depth

| Token | Value | Use |
| --- | --- | --- |
| `rounded-sm` | 6px | Small controls, checkboxes. |
| `rounded-md` | 12px | Inputs, menus, answer rows. |
| `rounded-lg` | 20px | Cards, panels, the notebook page. |
| `rounded-pill` | 9999px | Buttons, badges, chips. |
| Arch | a half circle on top, `rounded-md` below | The window through which a work's scene is seen. Only for scenes. |

Depth comes from the layers of a landscape and from surface colour, not from shadows. A single faint shadow (`0 1px 3px rgba(23,48,47,0.12)`) is allowed for menus and dialogs that float above content.

Do not open every page with the same banner. A page opens with a scene, with a plain heading, or directly with its content, whichever suits it.

## 7. Components

Built on shadcn/ui and themed with the tokens above.

- **Primary button:** `primary` background, white text, `label` type, height at least 48px, padding 12×24px, `rounded-pill`. Pressed: `primary-active`.
- **Secondary button:** transparent background, `ink` text, 2px `ink` border, same size. On dark surfaces: `on-deep` text and border.
- **Text link:** `primary`, always underlined in running text (not only on hover), so links are not identified by colour alone.
- **Card:** `surface-card` or `deep` background, `rounded-lg`, no shadow.
- **Work card:** the work's scene in an arch, then its title and author. Two columns on phones, or three small ones in a catalogue, never a sideways-scrolling strip.
- **Input:** `canvas` background, 1px `border-control` border, height 48px, `rounded-md`. Error: `error` border plus an error message below in `error` with an icon.
- **Badge:** `surface-card` background, `ink` text, `rounded-pill`.
- **Exam timer:** always visible (sticky on mobile), `ink` text; switches to `warning` with an icon in the last 5 minutes. Announced to screen readers at fixed intervals, not every second.

### Lessons

The topics of the language section are pages of the notebook. Inside a lesson a rule is squared paper with what to write
set largest, an example in handwriting, and wrong beside right with a cross and a tick. A small „Опитай“ exercise has a
pen line on its left. The text itself does not move.

### The notebook page (questions)

A question sits on one sheet: `canvas` paper with a faint square grid (28px, `hill` at 11% opacity), a 2px `ink` outline, `rounded-lg`, and a red margin line on the left. The answer circles stand in the margin, so question, answers and explanation share one left edge.

| Moment | Look |
| --- | --- |
| Answer letters | А, Б, В, Г inside the circles, as in the matura. |
| Counter | Handwriting in `pen`: „Въпрос 2 от 10“. |
| Chosen answer | A `pen` loop drawn around its circle, and bolder text. |
| Correct answer | `highlight-green` behind the text and a tick. |
| Wrong choice | A red line through the text and a cross. |
| Verdict | „Вярно“ or „Грешно“ in handwriting, then the explanation in normal type. |
| Progress | A small box per question that gets a tick or a cross. |

The grid stays faint enough that text over it keeps its contrast. In an exam the same sheet is used without feedback until the exam is submitted.

### The head of a work or an author

- The work's own landscape crosses the whole window, directly under the site header. A dark hill in front of it carries the title in very large cream serif, with the author, genre and year on one line. The hill is as tall as its text, so a title never runs over the picture. On a phone the hill lies under the picture.
- Below it: the text on the left; beside it the contents, one handwritten note at most, and the dark practice card. On a phone the practice card follows the text.
- The parts take the room they need: short names stand side by side, sentences go one under another on hairlines, and an empty part is left out. No panels around text.
- The text being read never moves.

### A catalogue

- The same head as a work, lower, with the landscape of the chosen theme. Under it one row of views; the open one has a `highlight` marker behind it.
- Works stand by school year and theme, with the picture, title and author only.

### Study text

At most two highlighted phrases in a paragraph, chosen by an editor, never by code. Margin notes are short facts from the reviewed notes, never invented remarks.

## 8. Accessibility

These rules resolve the accessibility gaps of the original reference and follow `.claude/CLAUDE.md` §8.

- **Contrast:** all text at least 4.5:1; large text (≥ 24px, or ≥ 19px bold) and control boundaries at least 3:1. Ratios in section 3.
- **Touch targets:** every interactive element at least **44×44px**, including icon buttons (the original reference used 36px). Adjacent targets have at least 8px between them.
- **Focus:** every focusable element shows a visible focus ring: 3px `pen` outline with 2px offset (`on-deep` on dark surfaces). Never remove outlines without a replacement.
- **Keyboard:** the full exam flow (choose answer, move between questions, submit) works with the keyboard alone.
- **Motion:** no essential information in animation; respect `prefers-reduced-motion`; never take over scrolling; nothing flashes more than three times per second. The full rules are in section 10.
- **Language:** pages declare `lang="bg"`.
- **Status:** correct/wrong/ungraded states use colour, icon, and text together.

## 9. Do and don't

**Do**

- Let every scene come from the work itself (section 11).
- Keep text on plain surfaces; over a landscape only the main heading, one sentence and one button.
- Let content lead: readable text, generous spacing, short paths to „Учи“, „Тестове“, „Пробна матура“.
- Show exam time and answer state clearly.

**Don't**

- Don't use anything from the "Not allowed" list in section 1.
- Don't use `rose-decorative` for text or controls.
- Don't add gamification (streaks, points, confetti, leaderboards) or dashboard clutter. The small rewards that are wanted: progress ticks, the sun rising with correct answers, and a stamp for a full score.
- Don't hide content in sideways-scrolling strips on phones.
- Don't use pure white or cool grey as the page background.
- Don't animate anything on practice or exam answering screens beyond what section 10 allows.
- Don't use smooth-scroll libraries, scroll snapping that traps the reader, or anything else that takes scrolling away from the browser.

## 10. Motion

Motion in BG Matura has one vocabulary. The values below are design tokens in `src/app/globals.css` and, for scripted motion, typed constants in `src/lib/motion.ts`; a unit test keeps them identical. Tooling decisions, measured bundle costs, and the measuring method are recorded in [documentation/MOTION.md](../documentation/MOTION.md).

### 10.1 Where motion is allowed

Every surface belongs to one tier. A page that is not listed belongs to the **content** tier until it is added here.

| Tier | Surfaces | Allowed |
| --- | --- | --- |
| **Showcase** | Headers of single works, home page `/`, learning hub `/uchi`, about page `/za-proekta` | Living scenes (10.9), expressive and scroll-driven motion, scene sequences, the `slow` and `deliberate` durations, the `xl` distance, the expressive spring. Never on the first paint of the main heading (see 10.6). |
| **Content** | Catalogues and reading pages below their opening scene: `/literatura`, `/avtori/*`, `/balgarski-ezik`, `/testove` and `/matura` topic and simulation lists, page transitions | A short reveal when a block first enters (at most `moderate`, at most `md` distance), state transitions, page transitions, living scenes inside work cards. Text that a student is reading never moves. No scroll-scrubbed animation of reading text. |
| **Focus** | Practice and exam answering screens (`/testove/[id]`, `/matura/[id]`), result review, the exam timer, every admin page | Only essential feedback: an answer becoming selected, a validation message appearing, the navigator updating, a dialog opening. In practice, a correct answer also raises the sun and sends one breath of wind (at most six seconds) through the scene above the sheet; the scene is still while the student thinks. Exams show no scene. Everything else: at most `base` duration, at most `sm` distance, the calm spring only. No scroll-linked, ambient, looping, or staggered motion, and nothing that moves while the student reads a question or chooses an answer. |

### 10.2 Tokens

| Token | CSS | Value | Use |
| --- | --- | --- | --- |
| Duration `fast` | `--duration-fast` | 120ms | Hover, press, and focus feedback. |
| Duration `base` | `--duration-base` | 200ms | Small state changes; the limit in the focus tier. |
| Duration `moderate` | `--duration-moderate` | 320ms | Panels, content entering the page; the limit in the content tier. |
| Duration `slow` | `--duration-slow` | 480ms | Showcase entrances. |
| Duration `deliberate` | `--duration-deliberate` | 720ms | The longest time-based animation allowed anywhere. Showcase only. |
| Easing `standard` | `ease-standard` | cubic-bezier(0.2, 0, 0, 1) | A change of state in place. |
| Easing `enter` | `ease-enter` | cubic-bezier(0.16, 1, 0.3, 1) | Something arriving. |
| Easing `exit` | `ease-exit` | cubic-bezier(0.7, 0, 0.84, 0) | Something leaving. |
| Spring `calm` | `ease-spring-calm` + `--duration-spring-calm` | stiffness 169, damping 26, mass 1 (critically damped, settles in 720ms) | Anything a student touches. No overshoot. |
| Spring `expressive` | `ease-spring-expressive` + `--duration-spring-expressive` | stiffness 196, damping 21, mass 1 (about 3% overshoot, settles in 580ms) | Showcase only. |
| Stagger `tight` | `--stagger-tight` | 40ms | Items of a list or grid. |
| Stagger `base` | `--stagger-base` | 80ms | A few large blocks. |
| Stagger maximum | `--stagger-max-total` | 400ms | No sequence takes longer from first item to last; later items share the last delay. |
| Distance `xs` … `xl` | `--motion-distance-xs` … `-xl` | 4, 8, 16, 32, 64px | How far something travels. `xl` is showcase only. All are 0 with reduced motion. |

The springs are also available in pure CSS: `linear()` curves sampled from the same physics, used with their matching duration.

### 10.3 Choreography

1. **One thing leads.** In every composition the content leads (the heading, the question, the card that was chosen), supporting text follows, controls come next, and decoration comes last. Decoration never moves before or more than the content it accompanies.
2. **Exit before enter.** What leaves goes first and faster (about two thirds of the entering duration, `ease-exit`); what arrives follows with `ease-enter`. Never cross two pieces of readable text at full opacity.
3. **Move together, move alike.** Elements that move at the same time share a direction and an easing. At most three groups move at once.
4. **Direction has meaning.** Vertical travel reveals (content rises into place by a distance token). Horizontal travel means sequence: next goes left, previous goes right. One axis per element; text is never rotated or skewed.
5. **Keep it near.** Scale changes stay between 0.96 and 1 everywhere except showcase illustrations. Nothing travels further than its distance token.
6. **Arrived text stays still.** Once text is readable, it does not drift, bob, or loop. Hover never moves layout; it may only change colour or a decorative underline.
7. **Scroll-driven motion is a scrub, not a trigger.** Progress follows the scroll position one to one, the timeline itself is linear (shape it with easings inside the keyframes), and scrolling back plays it backwards exactly. A scroll position never starts a time-based animation that cannot be reversed.

### 10.4 Reduced motion

`prefers-reduced-motion: reduce` gets an equivalent for every animation, never a missing piece.

- **The final state is the markup.** Build every element in its finished, readable position and animate *from* an offset. Without JavaScript, without support for a CSS feature, and with reduced motion, the student sees that finished state.
- **No travel.** With reduced motion the distance tokens become 0, so token-based transforms stay put. Do not add scale, parallax, rotation, or scroll-linked animation; scroll-driven sequences become ordinary stacked sections with the same content and controls.
- **Fades stay.** Opacity and colour transitions of at most `base` duration remain, because they explain a change without movement. View Transitions become an instant swap or a crossfade of at most `base`.
- **One check.** CSS uses the `motion-safe:` / `motion-reduce:` variants or the media query. Scripts use `usePrefersReducedMotion()` or `prefersReducedMotion()` from `src/lib/reduced-motion.ts`, which answer "reduce" whenever the preference is unknown (on the server, before hydration). Never re-implement the check.
- **Scenes are complete when still.** A scene is drawn by the server as a finished picture; movement only starts from it.

### 10.5 Pause, stop, and flashing

- Scroll-driven motion moves only while the reader scrolls, so it needs no pause control, but it must stop the moment scrolling stops.
- Anything time-based that moves, blinks, or loops for longer than five seconds has a visible pause or stop control, and does not run at all with reduced motion. Loading spinners are essential and exempt from the control, but they still stop with reduced motion (`motion-reduce:animate-none`, as `Button` already does).
- Nothing flashes more than three times in any one second. Large areas never alternate between light and dark; a change of brightness over more than a quarter of the viewport takes at least `base`.

### 10.6 Performance budget

| Budget | Limit | How it is measured |
| --- | --- | --- |
| Frame rate | Steady 60 fps on a mid-range phone; no frame over 16.7ms caused by our motion. | Chrome DevTools Performance panel with 4× CPU throttling as the mid-range-phone proxy, recording a scroll through the motion; plus the in-page frame-time script in `documentation/MOTION.md`. |
| Living scenes | At most 60 drawings a second, 30 on phones; under half of the main thread at 4× CPU throttling; nothing runs off screen, in a hidden tab, or after the device proves too slow. | `documentation/MOTION.md`. |
| Properties | Outside living scenes, only `transform`, `opacity`, `clip-path`, and small cheap `filter` values are animated. Never `width`, `height`, `top`, `left`, `margin`, `padding`, `box-shadow`, or font properties. | Code review; the Performance panel shows no Layout or Paint work during the animation. |
| Layout shift | 0 added Cumulative Layout Shift. Motion uses transforms, so the layout box never moves. | `PerformanceObserver` for `layout-shift` entries while loading and scrolling (script in `documentation/MOTION.md`), or Lighthouse. |
| Largest Contentful Paint | No regression. The main heading (the usual LCP element) is fully visible in its final place at first paint, without JavaScript, and is never faded in. | Lighthouse mobile preset, median of three runs before and after the change, and the `largest-contentful-paint` observer. |
| Added JavaScript | The scene engine (at most 10 KB gzip, shared, loaded after the page) is counted separately. Focus tier: 0 KB otherwise. Content tier: at most 5 KB gzip per route. Showcase: at most 10 KB gzip per route in the initial load, and at most 30 KB gzip in total including lazy-loaded chunks. Motion code loads only on the routes that use it. | Sum of `transferSize` of script resources for the route before and after (script in `documentation/MOTION.md`); every motion pull request states the result. |

### 10.7 Tooling

In order of preference (details, versions, measured costs, and fallbacks in `documentation/MOTION.md`):

1. **CSS**: transitions, keyframes, `@starting-style`, and **scroll-driven animations** (`animation-timeline: view()` / `scroll()`) for anything tied to scrolling. They run without JavaScript and off the main thread.
2. **View Transitions API** for page and state transitions.
3. **Motion `animate()` from `motion/mini`** (3.2 KB gzip, measured) when a script really has to drive an animation, lazy-loaded.

Not adopted: `motion/react` components, GSAP with ScrollTrigger, and every smooth-scroll library (Lenis and similar). Adding any of them is a design decision recorded here first.

### 10.8 Interaction and focus

- Keyboard, touch, and screen reader users reach everything that motion reveals. Content that is hidden at some point of an animation is still in the DOM in reading order and is never `display: none` or `visibility: hidden` only because of an animation stage.
- A transition never moves or traps focus. Targets stay at least 44×44px through the whole animation.
- Native scrolling, keyboard scrolling (Space, Page Down, arrow keys), anchor links, find in page, and back/forward always keep working.

### 10.9 Living scenes

What makes drawn movement look artificial is everything swaying in one rhythm, on a loop, without a cause. So:

1. **One cause.** Each scene has one wind: calm spells, then uneven gusts that cross from one side to the other. Trees, grass, smoke, petals and flags all answer that same wind. Rain and hail slant the way it blows.
2. **Own weight.** Each thing answers with its own stiffness: grass at once, poplars quickly, oaks late; each overshoots a little and settles.
3. **No loops.** Movement comes from wandering noise and simple physics, never from a short repeated keyframe.
4. **Visible without searching.** A visitor notices within a few seconds that the scene is alive, and is never pulled away from the text.
5. **Physically right.** Smoke keeps its bends as they rise; birds beat and glide and shrink with distance; animals move the way they face.
6. **Rare things stay rare.** Lightning, a lamp going out, a ringing bell: seconds apart, never in step.

## 11. Scenes and illustration

- **Drawn from the text.** A work's scene shows what the text describes: its place, season, hour, weather, objects and creatures. What moves in it moves because of the text (the hail in „Градушка“, the still water of „Спи езерото“). Nothing is added because it looks nice. Read the text or a reliable source first, and record the source and the details used in `documentation/FEATURES/work-scenes.md`.
- **When the text gives no place,** as in many poems, use its central image or object, not a generic landscape.
- **Style:** flat shapes, two or three tones per object, thin detail lines, no outlines around everything, no gradients except skies and smoke. Light has one source per scene. Bulgarian buildings, plants and clothes of the right period.
- **People** are small, turned away or in shadow. A character may be shown closer when the work is about them (Бай Ганьо, the child in „Молитва“). Never an invented portrait of a real person.
- **Fallback:** a work without its own scene gets a scene for its theme, so new works still look intentional.
- **Format:** original SVG made for this project, drawn by code into files of at most about 10 KB gzip each; the drawing code never reaches the browser. No stock photos. Origins are recorded in `documentation/ATTRIBUTION.md`.
- Scenes are decorative: hidden from screen readers, and never the only place where a fact appears.

## 12. Open items

- An original BG Matura logo is not designed yet (#293); the serif wordmark is used until then.
- Dark mode is not part of the MVP.
- Final wording for secondary pages is decided per feature and added to section 2.
