# Homepage

Rebuilt in #296 after the chosen design (#292). It says each thing once: what the site is, the works, one real question, the
mock exam.

## Where it lives

| File | Owns |
| --- | --- |
| `src/app/page.tsx` | Reads the works and the question, and the "in development" note. Rendered per request. |
| `src/features/home/components/home-page.tsx` | The page: hero, works, question, mock exam |
| `src/features/home/components/trial-question.tsx` | The question on its notebook sheet; the only client code besides the scenes |
| `src/features/home/server/trial-question.ts` | Picks the question and grades the answer |
| `src/features/home/server/check-trial-answer.ts` | The Server Action the browser calls |
| `listHomeWorks` in `src/features/literature/server/catalog.ts` | Four works, from a short list of preferred ones, filled up with other public works |
| `wide-home`, `wide-home-phone` in `src/features/scenes/drawing/wide-scenes.ts` | The landscape. A phone shows the right end of a wide drawing, so it has its own composition. Only the visible one is loaded. |
| `src/app/home.css` | Layout and the scroll moment |

## The question

`findTrialQuestion` takes a random published question with choices that a practice could also use, without a reading text or a
picture, and prefers a prompt of up to 140 characters. Only its id, prompt and options reach the browser. `checkTrialAnswer`
validates the input and grades with the same grader as practices and exams; for a draft, a hidden topic or an option of another
question it returns nothing. No attempt is created and nothing about the visitor is stored. „Още въпроси“ starts a real practice.

## Without a database

The page still opens: a failed read is logged, and the works and the question are left out. They are also left out when nothing
suitable is published.

## Motion

- The landscape is a living scene ([work-scenes.md](work-scenes.md)) with its pause button.
- One scroll moment: the sun, clouds, mountains, hills and village sink at different speeds (`scene-depth-*`), so the hills part
  as the page moves on. It is a CSS scroll timeline. Without support or with reduced motion the picture simply scrolls away.
- At the top the site header has the colour of the sky; it returns to paper over the first 20rem.
- The heading and all text stand still.

## No loading boundary above the homepage

React streams a Suspense boundary *out of line*, to be revealed by a script, once the bytes already sent plus the boundary's HTML pass its 12,800-byte chunk size, or when a stylesheet is first imported inside the boundary. Out-of-line content stays hidden without JavaScript, so there is no root `loading.tsx` (#183). A route that needs a loading message can add its own. The browser test "homepage without JavaScript" fails if the content is ever outlined again.

## Tests

- `home-page.test.tsx`: the order of the page, its links, the page without works or a question, and the question's states.
- `tests/integration/trial-question.test.ts`: no answer in what is shown, grading, and what is refused.
- `tests/browser/home.spec.ts`: without JavaScript, with reduced motion, answering the question, the scroll moment.
