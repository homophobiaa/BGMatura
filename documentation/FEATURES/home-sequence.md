# Homepage scene sequence and study-loop storyboard

> Issues #182 (scene sequence) and #183 (storyboard). Follows the motion rules in [DESIGN.md section 10](../../.claude/DESIGN.md#10-motion) and the tooling decision in [MOTION.md](../MOTION.md). The homepage is a showcase surface.

## Where it lives

| File | Owns |
| --- | --- |
| `src/app/page.tsx` | Composes the sequence and the "in development" note. |
| `src/features/home/components/HomeSequence.tsx` | The title scene, the storyboard, and the closing call to action, as finished markup (a Server Component). |
| `src/features/home/components/HomeSceneArt.tsx` | The book drawn in the title scene: decorative, hidden from assistive technology, without text. |
| `src/features/home/components/home.module.css` | The title and closing scenes: static layout and, inside one guard, the pinned scroll-driven version. |
| `src/features/home/components/StudyLoopStoryboard.tsx` | The five storyboard steps, their captions, the step navigation, and the back and next controls (a Server Component). |
| `src/features/home/components/StudyLoopDemos.tsx` | The only client code: the real answering components with demo data, and the demo countdown with its stop control. |
| `src/features/home/components/storyboard.module.css` | The storyboard: the stacked list of steps and, inside one guard, the pinned version. |
| `src/features/home/study-loop-demo.ts` | The synthetic demo question, lesson, exam position, and self-review. |

## The page

1. **Title scene.** Title, introduction, primary action, links to every storyboard step, and a "Превърти надолу" cue fixed to the bottom of the screen (a link to the storyboard; it fades out as soon as the reader scrolls and is left out on screens under 40rem tall). While pinned, a book's cover turns open, its pages are written, and a ribbon drops. Scrolling away splits the title into its two lines; scrolling back reassembles it.
2. **Storyboard „Един въпрос, целият път“.** One demo question card goes through the study loop (below).
3. **Closing scene.** „Започни безплатно, без регистрация.“ and the primary action; the underline is drawn while it holds.

## The storyboard

| # | Step (anchor) | Caption heading | What the card shows | Real component |
| --- | --- | --- | --- | --- |
| 1 | Учи (`#stapka-uchi`) | Започни с урока | A lesson card for the work the question is about. | — |
| 2 | Тестове (`#stapka-testove`) | Провери се с въпрос | The question with an answer chosen. | `MultipleChoiceAnswer` |
| 3 | Обратна връзка (`#stapka-obratna-vrazka`) | Виж защо | „Вярно“, the explanation, and the graded options. | `MultipleChoiceAnswer` with `feedback` |
| 4 | Пробна матура (`#stapka-probna-matura`) | Опитай с време | The running countdown and the question navigator on the same question. | `ExamCountdown`, `QuestionNavigator` |
| 5 | Преглед (`#stapka-pregled`) | Прегледай и сравни | A written answer next to the guidance and criteria. | `WrittenSelfReview` |

### Demo content

- Every card carries „Демо · Пример, не е изпитен материал“. The data lives in `study-loop-demo.ts`, never comes from the question bank, and asks only about a plain fact (the author of „Под игото“). The single "answer key" there is the demo's own and exists only to show what feedback looks like; real feedback is graded on the server.
- The cards are pictures of the product: everything inside them is `inert`, so no radio button or navigator button can be focused, clicked, or reached by a screen reader. Each step's caption says in words what the card shows.
- The demo countdown is the real `ExamCountdown` counting down from a demo time that says nothing about the length of the real exam. A clock that keeps changing next to other content needs a way to stop it (DESIGN.md 10.5), so the card has „Спри часовника“ / „Пусни часовника“; stopping keeps the time shown. With reduced motion, and on the server before the preference is known, the clock does not run and shows its start time in the countdown's own style; the button then keeps its place invisibly, so nothing shifts when it appears.

### Moving between steps

- A step navigation (numbers 1–5 with the step names; on phones in the pinned version only the numbers are shown, and every link keeps its full name for screen readers) links to every step.
- Every step has **Назад** and **Напред** controls to its neighbours (links with the neighbour's name for screen readers). They are in-page links, so they work without JavaScript, move the keyboard focus starting point, and keep back and forward working.
- The title scene's „Твоята подготовка, стъпка по стъпка“ list links to the same anchors.

## How it works

- **Static first.** The markup is the finished page. Without JavaScript, with `prefers-reduced-motion: reduce`, without `animation-timeline` support, or on short screens (under 34rem for the title and closing scenes, under 42rem for the storyboard, which needs room for a caption and a card on one screen) it is a plain stack: the steps are an ordinary list with each card shown whole.
- **Pinning.** Inside the guard each scene and each step is a tall section whose stage is `position: sticky` and 100svh tall. Scrolling is never intercepted. The step navigation is sticky above the steps and fades out with the last step.
- **Progress.** Each section is a view timeline (`--scene` for the scenes, `--step` for the steps): *entry* while it slides in, *contain* while pinned, *exit* while it slides out. All choreography is keyframed against those ranges, so it follows the scroll one to one and plays backwards exactly. The steps also expose their timelines as `--step-1` … `--step-5` (with `timeline-scope` on the storyboard), so the navigation can ring the step that is on screen, and the storyboard is the `--story` timeline that fills the progress line under the navigation.
- **Holding during hand-overs.** During entry and exit a linear translation cancels the scroll, so the outgoing stage dissolves in place and the incoming one rises in place: exit before enter. The translation has no fill, so outside those ranges the stage sits at its real position, which is what anchors, focus, and find in page scroll to. The first step scrolls in normally instead of holding, so it never overlaps the storyboard introduction.
- **One card.** Every step draws the card frame at exactly the same place (beside the caption from tablet width, above it on phones, at a fixed height). During a hand-over the outgoing face dissolves (exit 5–35%), the incoming frame fades in over the identical outgoing one (entry 30–55%), and the incoming face rises into it (entry 50–85%): the reader sees one card whose content changes. While a step holds, its rows (theme chips, answer options, navigator buttons, criteria) settle one after another and the explanation unrolls. In the pinned version a card that is longer than the frame fades out at its bottom edge.
- **No invisible targets.** Stages ignore pointer events; content takes them only once it is at least half visible (a discrete `pointer-events` keyframe).
- **Find in page and anchors.** Readable text has arrived by entry 88–91% and starts leaving after exit 5%, so the browser's scroll positions for an anchor, a focused link, or a find match always show readable text.
- **First frame.** Only the title scene is rendered when the page opens: later stages use `content-visibility: auto`, and on phones the book is rendered only once the title scene pins.

## No loading boundary above the homepage

React streams a Suspense boundary *out of line*, to be revealed by a script, once the bytes already sent plus the boundary's HTML pass its 12,800-byte chunk size, or when a stylesheet is first imported inside the boundary. Out-of-line content stays hidden without JavaScript. The root `src/app/loading.tsx` put every page inside such a boundary, which capped the homepage at about 12.8 KB of HTML and forced its stylesheet into the root layout. The storyboard, which renders the real components, does not fit that budget, so the root `loading.tsx` was removed (the follow-up that #182 recorded). Pages now render without a generic loading message; a route that needs one can add its own `loading.tsx`. The admin area keeps its own. The browser test "homepage without JavaScript" fails if the content is ever outlined again.

## Verification (2026-12-15, #183)

Production build, Playwright Chromium (headless), at 320×568, 390×844, 768×1024, and 1280×800, each with reduced motion on and off and with JavaScript on and off:

- no horizontal overflow, no loading message;
- reduced motion: nothing pinned, no animations, every step heading fully visible; 320×568 gets the stacked storyboard (too short to pin), the others pin with motion on;
- every step link lands on a fully visible step heading; find in page lands on visible, in-view step text;
- the demo clock does not run with reduced motion and can be stopped and restarted otherwise (component test).

Performance, same harness, three runs each (headless Chromium rasterises in software; a real mid-range phone has not been measured):

| Measure | Result |
| --- | --- |
| Script on `/` | The storyboard's client components are one homepage-only chunk of 4.1 KB gzip (the only chunk in the homepage HTML that other routes do not list), under the 10 KB showcase budget. Other pages fetch it only when a link to `/` prefetches the route, so a `transferSize` sum taken after load includes it there too. |
| Cumulative Layout Shift, load and full scroll | 0 for visitors at every width (the header keeps room for its account link while it loads); about 0.002 on desktop for a signed-in student, whose name is wider than the reserved room |
| Frame time, desktop 1280×800, full scroll | median 16.6–16.7ms, p95 17.9–18.9ms, frames over 33ms: 1, 0, 0 |
| Frame time, phone 390×844 at 4× CPU | median 16.7ms, p95 19.4–23.8ms, frames over 33ms: 18, 10, 13 (max 138–281ms, while new steps first render) |
| Largest Contentful Paint | desktop 188–284ms; phone at 4× CPU 476–612ms (title text) |
