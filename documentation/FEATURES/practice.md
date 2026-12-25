# Practice pages

Issues #80, #84, #85, #88 and #89. The pages are the student interface for the attempt
API in [assessment-attempts.md](assessment-attempts.md). They add no grading: every
answer is graded by the server, and the pages only show what the server returns.

## Where things live

| Part | File | Owns |
| --- | --- | --- |
| Choosing | `src/app/testove/page.tsx`, `src/features/practice/components/practice-chooser.tsx` | Topics, works, whole years, the number of questions, and the button that says what will start |
| What can be chosen | `src/features/practice/server/practice-topics.ts` (`readPracticeCatalog`), `src/features/practice/practice-selection.ts` | Public topics and works with usable questions, counting, the validated selection |
| Start | `src/features/practice/components/start-practice-button.tsx` | `POST /api/attempts`, busy/error states, navigation to the new session |
| Session page | `src/app/testove/uprazhnenie/[attemptId]/page.tsx` | Checks the address only; the attempt is read in the browser |
| Session | `src/features/practice/components/practice-session.tsx` | Loading, answering, navigation, finishing |
| Feedback | `src/features/practice/components/question-feedback.tsx` | Locked answer, outcome, reference answer, explanation, self-review guidance |
| Summary | `src/features/practice/components/practice-summary.tsx` | Right answers, objective-only points, review list, retry (all or only the mistakes), related lessons |
| Response shape | `src/features/practice/attempt-view.ts` | Zod schema of the API response and outcome labels |
| Links in | `src/app/balgarski-ezik/[slug]/page.tsx`, `src/app/literatura/[slug]/page.tsx` | „Упражни темата“ and work practice sections |

## Data flow from question to feedback (#94)

| Step | Module | Owns |
| --- | --- | --- |
| Editor saves and publishes | `POST /api/admin/questions` → `saveQuestionDraft` (`src/features/questions/server/question-drafts.ts`), `setQuestionPublication` (`question-status.ts`) | Admin authorization, Zod validation, publication checks ([question-publication.md](question-publication.md)) |
| Start | `POST /api/attempts` (`src/app/api/attempts/route.ts`) → `startPractice` (`src/features/attempts/server/start.ts`) | Validated choice, up to 40 published questions (`practiceQuestionWhere`), snapshot capture, owner token |
| Snapshot | `captureQuestionSnapshots` (`src/features/questions/server/question-snapshots.ts`) | The immutable question version and points every later grade uses ([question-snapshots.md](question-snapshots.md)) |
| Read | `GET /api/attempts/{id}` → `readAttempt` (`session.ts`) | Ownership (`withOwnedAttempt`, `persistence.ts`), public projection (`toPublicQuestion`), feedback only for answered questions |
| Answer | `POST /api/attempts/{id}` `save` → `saveAttemptAnswer` (`session.ts`) | `answerSchema` and `validateAnswer` (`answers.ts`), revision check, grading, persisting the evaluation |
| Grade | `evaluateAnswer` (`answers.ts`) → `gradeMultipleChoice`, `gradeShortResponse`, `evaluateWrittenResponse` (`src/features/questions/server/`) | The single scoring source for practice and exams ([grading-service.md](grading-service.md)) |
| Finish | `finish` → `finishAttempt` → `summarizeAttempt` (`result.ts`) | The objective-only summary |
| UI | `practice-session.tsx`, `question-feedback.tsx`, `practice-summary.tsx` | Showing what the server returned; no local grading |

Decisions that the flow relies on:

- **Normalization.** Short responses are compared after the normalization in
  [short-response-grading.md](short-response-grading.md): Unicode form, stress marks,
  whitespace, case, dashes and surrounding punctuation. Spelling, word order and partial
  answers are not forgiven. A Latin-letter response to a Cyrillic key is `ungraded`, not wrong.
- **Ungraded semantics.** Written answers are `self-review` or `ungraded`, carry no points and
  never count in the maximum. Unanswered objective questions count in the maximum as zero.
- **Repeated submissions.** A practice answer is final. Re-sending the same value (a retry
  after a lost response) returns the stored result; a different value is a `409 conflict`.
  Finishing twice returns the same stored summary.
- **Ownership.** Every read and write needs the attempt's cookie (or its linked account). A
  question ID that is not part of the attempt is `400 invalid`; another browser gets `404`.
  Feedback (explanation, key, accepted answers, guidance) is returned only for a question
  the owner has answered.
- **Snapshots.** Points are captured per question at start. Editing or unpublishing a question
  later removes it from new practice but never changes an earlier attempt's grade, feedback
  or summary.

## Why the session is read in the browser

The attempt cookie is scoped to `/api/attempts/{id}`, so a server-rendered page cannot
see it. The page at `/testove/uprazhnenie/{attemptId}` therefore renders no attempt data and the
client component fetches it. Lessons and works to study next come with the finished attempt
(`findRelatedStudy`), those behind the mistakes first.

## Choosing what to practise (#300)

- A choice is any mix of topics and works. **Nothing chosen means everything**, and the page says so.
  The list of single works is closed at first.
- The page gets no questions, only counts: `groups` says how many questions share the same topics and works.
  From that `countAvailable` gives the exact number of different questions in any choice.
- Sizes are 5, 10, 20 and 40 (`practiceSizeLimit`), or all there are when fewer. The last one on offer is remembered as
  "as many as possible", so it grows with a wider choice.
- `startPractice` validates the choice again: up to 200 topics and 200 works, a size from 1 to 40, and every id must be public,
  otherwise `404`. It draws the questions at random with no repeats and keeps them in their usual order,
  with questions on the same text together.
- `Attempt.topicId` is set only for a practice on exactly one topic. A mixed one stores a title such as „2 теми и 1 произведение“.
- The school years come from `src/features/topics/school-year.ts`, by the theme's slug. A literature topic outside the
  programme is listed under „Други теми по литература“.
- Every theme is its picture, and only the pictures that are part of the practice move.

## Flow

`StartPracticeButton → POST /api/attempts → /testove/uprazhnenie/{attempt} → GET /api/attempts/{id} →
answer → POST save (one question, expectedRevision) → server-graded question → feedback`

- Feedback appears only from the save response, never from local checks.
- A practice answer is final once sent; the page says so before sending.
- Drafts that were not sent stay in memory while moving between questions. Sent answers
  and the current position are on the server, so a refresh restores them.
- Position saves are best-effort; a failed one never blocks studying.
- Finishing with unanswered questions asks for confirmation.
- The summary shows points only for automatically scored questions, with written and
  ungraded answers counted separately. Unanswered objective questions count in the maximum,
  as the server's result defines.
- „Ново упражнение по темата“ starts a new attempt; after a mixed practice „Избери ново упражнение“ leads back to the choice. The earlier attempt keeps its own cookie
  and URL, so its summary stays readable on the same device.

## Layout and feedback motion (#187, #301)

Every state of a practice (loading, answering, finished) shares one frame, `PracticeFrame`: the landscape, the topic's
title, and a desk in front of it.

| Part | Where | What it does |
| --- | --- | --- |
| Landscape | `src/features/scenes/components/sunrise-landscape.tsx`, `public/scenes/wide-practice.svg` | Rests while the student reads. After a right answer its sun climbs and it moves for five seconds. |
| Question boxes | `question-boxes.tsx` | One box per question with a number, then a tick, a cross, or a dash where nothing is graded. They also move between questions. |
| Sheet | `.notebook-sheet` in `src/app/notebook.css` | The question, the answers in the margin, and the next action right under them. |
| Verdict | `OutcomeLine` in `question-feedback.tsx` | „Вярно“ or „Грешно“ in handwriting, the points, then the explanation. |
| Results | `practice-summary.tsx` | Right answers out of the graded questions, what to do next, the review, and a stamp when everything is right. |

- **The next step is one button.** „Провери отговора“ turns into „Следващ въпрос“, which goes to the next question without an
  answer, and into „Виж резултата“ when none is left. „Пропусни засега“ goes on without answering.
- **Keys.** А–Г or 1–4 choose an answer and Enter presses the main button. They work only while the focus is inside the
  question (WCAG 2.1.4); the question gets the focus when it opens and after each step. Typed answers are never affected.
- **Only the mistakes.** „Повтори само сгрешените“ sends `retry-mistakes` to `POST /api/attempts/{id}`. `retryPracticeMistakes`
  (`src/features/attempts/server/start.ts`) needs the student's own finished practice and starts a new attempt with the
  questions graded as wrong that are still published.
- **Never colour alone.** A right answer has a highlight and a tick, a wrong one a line through it and a cross; both also
  carry the words for screen readers.

The feedback follows one fixed sequence that ends by 560ms (`src/app/practice-feedback-motion.css`): the highlighter runs,
the signs are drawn and the verdict appears, the explanation unfolds, and the box above gets its sign. It plays once, only
for an answer that was just graded. With reduced motion everything is simply in place.

## Which topics appear

A topic is listed when it is visible (its whole ancestry is published) and has at least one
question that `startPractice` would use. Both use `practiceQuestionWhere` from
`src/features/attempts/server/start.ts`, so the list never offers a topic that would fail to start.
Work pages list the practice topics of published questions linked to that work.

## Verification

- Unit: `src/features/practice/attempt-view.test.ts` (outcomes never score written answers, announcements).
- Component: `src/features/practice/components/practice-session.test.tsx` (feedback plays and is announced once, never on return; queued position saves).
- Integration: `tests/integration/practice-topics.test.ts` (visibility, counts, lessons, work links).
- Browser: `tests/browser/practice.spec.ts` covers start, wrong and right answers, drafts across
  navigation, refresh recovery, the unanswered warning, self-review guidance, the summary,
  a retry as a new attempt, and that another browser cannot open the session.
- Unit: `src/features/attempts/server/answers.test.ts` (captured allocations govern points,
  zero-point allocations, ambiguous and written answers, answer validation, repeated values) and
  `src/features/questions/server/*.test.ts` (graders and normalization).
- Integration: `tests/integration/assessment-attempts.test.ts` (ownership, revisions, repeated saves,
  persisted summary) and `tests/integration/practice-boundaries.test.ts` (editor authorization,
  pre-answer payloads, tampered and foreign requests, feedback only for answered questions,
  unpublishing without changing finished results).
- Browser: `tests/browser/admin-questions.spec.ts` follows one multiple-choice question from the
  editor to anonymous practice feedback, using the same bank record.

Run them with:

```sh
npm test
npm run db:test:start
npm run test:integration -- tests/integration/practice-boundaries.test.ts tests/integration/assessment-attempts.test.ts
npm run test:e2e -- tests/browser/practice.spec.ts tests/browser/admin-questions.spec.ts
```
