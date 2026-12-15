# Practice pages

Issues #80, #84, #85, #88 and #89. The pages are the student interface for the attempt
API in [assessment-attempts.md](assessment-attempts.md). They add no grading: every
answer is graded by the server, and the pages only show what the server returns.

## Where things live

| Part | File | Owns |
| --- | --- | --- |
| Topic list | `src/app/testove/page.tsx`, `src/features/practice/server/practice-topics.ts` | Visible topics with usable questions, their lessons, start buttons |
| Start | `src/features/practice/components/start-practice-button.tsx` | `POST /api/attempts`, busy/error states, navigation to the new session |
| Session page | `src/app/testove/[topicId]/[attemptId]/page.tsx` | Public lesson links only; the attempt is read in the browser |
| Session | `src/features/practice/components/practice-session.tsx` | Loading, answering, navigation, finishing |
| Feedback | `src/features/practice/components/question-feedback.tsx` | Locked answer, outcome, reference answer, explanation, self-review guidance |
| Summary | `src/features/practice/components/practice-summary.tsx` | Objective-only points, counts, review list, retry, related lessons |
| Response shape | `src/features/practice/attempt-view.ts` | Zod schema of the API response and outcome labels |
| Links in | `src/app/balgarski-ezik/[slug]/page.tsx`, `src/app/literatura/[slug]/page.tsx` | „Упражни темата“ and work practice sections |

## Data flow from question to feedback (#94)

| Step | Module | Owns |
| --- | --- | --- |
| Editor saves and publishes | `POST /api/admin/questions` → `saveQuestionDraft` (`src/features/questions/server/question-drafts.ts`), `setQuestionPublication` (`question-status.ts`) | Admin authorization, Zod validation, publication checks ([question-publication.md](question-publication.md)) |
| Start | `POST /api/attempts` (`src/app/api/attempts/route.ts`) → `startPractice` (`src/features/attempts/server/start.ts`) | Visible topic, up to ten published questions (`practiceQuestionWhere`), snapshot capture, owner token |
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
see it. The page at `/testove/{topicId}/{attemptId}` therefore renders only public data
(lessons for the topic) and the client component fetches the attempt. The topic id in
the URL is used only for those public links and for „Ново упражнение“; it grants nothing.

## Flow

`StartPracticeButton → POST /api/attempts → /testove/{topic}/{attempt} → GET /api/attempts/{id} →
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
- „Ново упражнение по темата“ starts a new attempt. The earlier attempt keeps its own cookie
  and URL, so its summary stays readable on the same device.

## Layout and feedback motion (#187)

The topic list explains the three steps of a session and shows each topic as a card with its
question count, lessons to review first, and the start button. A session shows the title and a
progress bar of answered questions, the question navigator in a sticky left column from 1024px
(before the question in the DOM, so visual and reading order match), the question card, and the
finish controls. While the attempt loads, a static skeleton with a status message holds its place. Panels, the summary ring and
the outcome tiles are described in [student-flow-surfaces.md](student-flow-surfaces.md) (#245).

Answer feedback follows one fixed sequence that ends by 560ms (practice is the focus tier of
DESIGN.md section 10, so each step is at most `base` long and `sm` far, without overshoot):
the chosen option or sent text settles (scale 0.98 → 1), the right/wrong markers and outcome
line rise in, the explanation, accepted answers, or self-review guidance unfurl (a `clip-path`
wipe, so the layout is final from the first frame), and the progress bar and the navigator's
check mark advance. The steps are distinct parts of one change, not a staggered list.

- `PracticeSession` sets `data-feedback-reveal` only on the question it has just graded; moving
  to another question clears it, so returning to an answered question shows the final state.
- The outcome is announced once through a single `role="status"` message
  (`feedbackAnnouncement` in `attempt-view.ts`), and focus moves to the question heading because
  the send button is gone. Navigating clears the message.
- Shared components only gain data attributes (`data-feedback-marker`, `data-feedback-explanation`,
  `data-feedback-answer`); their props are unchanged. Styles: `src/app/practice-feedback-motion.css`.
- With reduced motion the final state appears at once. No added JavaScript beyond state.

Position saves are queued so each one names the position the previous save stored; quick
back-and-forth navigation no longer produces conflicting saves that left a stale position.
Sending an answer and finishing wait for the queued position saves first, so by the time
feedback or the summary appears, the position is stored and a refresh restores it.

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
