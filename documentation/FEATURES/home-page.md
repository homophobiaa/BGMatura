# Homepage

> Issue #230 replaced the pinned scene sequence and storyboard of #182/#183 with a composed landing page: the pinned version left most of each screen empty while it waited for the scroll. The homepage is a showcase surface; motion rules are in [DESIGN.md section 10](../../.claude/DESIGN.md#10-motion), shared visual pieces in [public-surfaces.md](public-surfaces.md), tooling in [MOTION.md](../MOTION.md).

## Where it lives

| File | Owns |
| --- | --- |
| `src/app/page.tsx` | Renders the homepage and the "in development" note. Static: no database read, so the page stays cached. |
| `src/features/home/components/HomePage.tsx` | The hero, „Откъде да започнеш“, „Как работи“ (`#kak-raboti`, linked from `/uchi`), and the closing call to action (a Server Component). |
| `src/features/home/components/HomeHeroArt.tsx` | The hero composition: papers on a desk built from HTML and CSS. Decorative, hidden from assistive technology. |
| `src/features/home/components/HomeFeatures.tsx` | „Какво те чака“: four features, each with a live preview. |
| `src/features/home/components/StudyLoopDemos.tsx` | The only client code: the real answering components with demo data, and the demo countdown with its stop control. |
| `src/features/home/components/home.module.css` | Layout and, inside two guards at the end, all homepage motion. |
| `src/features/home/study-loop-demo.ts` | The synthetic demo question, lesson, exam position, self-review, and result. |

## The page

1. **Hero.** Eyebrow, the title „Учи с разбиране. Подготви се спокойно.“ with a hand-drawn coral stroke under its second line, the introduction, two actions (Учи, Пробна матура), and three promises. Beside it (below it on phones) a composition of four papers: a lesson page, the demo question with its answer marked right, the exam clock, and a result.
2. **Откъде да започнеш.** Four cards that are each one link: Литература, Български език, Тестове, Пробна матура.
3. **Какво те чака.** A bento grid of four features (practice with explanations, the timed exam, the result, lessons by topic). Each has a preview built from the real components (`MultipleChoiceAnswer`, `ExamCountdown`, `QuestionNavigator`) or plain markup with the demo data.
4. **Как работи.** Four steps joined by a dashed line: read, practise, take a mock exam, review.
5. **Closing band.** „Започни безплатно, без регистрация.“ on the primary colour, with both actions.

### Demo content

- Every preview carries „Демо · Пример, не е изпитен материал“. The data lives in `study-loop-demo.ts`, never comes from the question bank, and asks only about a plain fact (the author of „Под игото“). The single "answer key" there exists only to show what feedback looks like; real feedback is graded on the server.
- Previews of controls are pictures: the answer options and the navigator sit inside `inert` frames, so nothing in them can be focused or changed. Each feature's text says in words what its preview shows. The hero composition repeats the same demo data and is `aria-hidden`.
- The demo countdown is the real `ExamCountdown` counting down from a demo time that says nothing about the length of the real exam. A clock that keeps changing next to other content needs a way to stop it (DESIGN.md 10.5), so it has „Спри часовника“ / „Пусни часовника“. With reduced motion, and on the server before the preference is known, it does not run.

## Motion

The markup is the finished page; without JavaScript, without scroll-driven animation support, or with reduced motion the student gets the same content, still. Nothing is pinned and scrolling is never intercepted.

| When | What moves |
| --- | --- |
| Page opens (time-based, under a second, never loops) | The title and introduction are in place at first paint (they are the Largest Contentful Paint). The coral stroke under the title draws itself, the actions and promises rise in, then the four papers land one after another with the expressive spring, the rings of the clock and the result fill, and the tick and coral marks pop in. „Откъде да започнеш“ cards rise in `tight` apart. |
| Scrolling past the hero (scrub) | Each paper drifts up at its own depth (24–160px), so the composition separates into layers as it leaves. |
| Scrolling through the page (scrub) | Feature cards rise in from `xl` and their previews follow; the coral wash in each card's corner drifts. The dashed line of „Как работи“ draws itself and the step icons pop in one after another. The closing band rises in while its rings turn and its large letter drifts. |
| Pointer | Cards lift by `xs` and settle to 0.98 while pressed; their icon tilts and their arrow nudges forward (see [public-surfaces.md](public-surfaces.md)). |

Scroll-driven parts follow the scroll one to one and play backwards exactly. Readable text only rises into place while it enters and never moves after that.

## No loading boundary above the homepage

React streams a Suspense boundary *out of line*, to be revealed by a script, once the bytes already sent plus the boundary's HTML pass its 12,800-byte chunk size, or when a stylesheet is first imported inside the boundary. Out-of-line content stays hidden without JavaScript. The root `src/app/loading.tsx` used to put every page inside such a boundary, which capped the homepage at about 12.8 KB of HTML, so it was removed (#183). A route that needs a loading message can add its own `loading.tsx`. The browser test "homepage without JavaScript" fails if the content is ever outlined again.

## Tests

- `HomePage.test.ts`: heading order, links to every part of the product, the `#kak-raboti` anchor, demo labels and inert previews, the decorative hero, and that all motion sits inside the reduced-motion guard and never touches the title.
- `StudyLoopDemos.test.tsx`: the demo clock does not run with reduced motion and can be stopped and restarted.
- `tests/browser/home.spec.ts`: the page without JavaScript, with reduced motion (nothing still running, every section fully visible, the clock still), and the `/uchi` link to `#kak-raboti`.
