# Exam pages (student side)

The public pages of the timed exam simulation. The backend they use is described in
[assessment-attempts.md](assessment-attempts.md); this document covers what the student sees.

| Route | File | Owns |
| --- | --- | --- |
| `/matura` | `src/app/matura/page.tsx` | Catalog of published, available curated exams (`listPublicExams`), with cursor paging through `?sled=`. Every exam is a booklet (`exam-card.tsx`) with its own picture (`sceneForExam`), time, tasks and points. Empty and error states. |
| `/matura/[examId]` | `src/app/matura/[examId]/page.tsx` | The cover sheet on the `wide-exam` landscape: time, tasks, points, parts and the start fit on one screen. The rules and the provenance are one click away (`<details>`). An exam with fewer than three parts says that it is only a part of the matura (`isPartOfMatura`, for #281). Unknown or unavailable exams are a 404. |
| Start | `src/features/exams/components/start-exam-panel.tsx` | Two-step start (the clock starts when the attempt is created). `POST /api/attempts` through `src/features/attempts/attempt-client.ts`, then the attempt page. |
| `/matura/opit/[attemptId]` | `src/app/matura/opit/[attemptId]/page.tsx`, `src/features/exams/components/exam-workspace.tsx` | The timed workspace. A client page, because the attempt cookie is scoped to `/api/attempts/{id}` and the server page cannot read it. Loads the attempt (`GET`), shows the sticky timer and save state, the question with its answer control, the navigator, and the submission review. A finished attempt goes to the result page. |

Shared pieces:

- `src/features/exams/exam-presentation.ts`: Bulgarian labels for classification and verification, durations, points and counts.
- `src/features/exams/exam-paths.ts`: the URLs of the flow.
- `src/features/exams/components/exam-facts.tsx`: the three numbers and the parts, shared by the list and the start.

The catalog never shows answer keys: it reads only the public catalog projection. Starting creates a
new attempt every time, so starting again never replaces an earlier result.

## Demo data

`npm run db:seed:demo -- --publish` also creates a `[ДЕМО]` exam with a conditional, invented
blueprint (six tasks, 30 minutes) so the flow can be tried locally. It is labelled as demo content in
its title, configuration session, and verification gaps.

## The active exam

- **What reaches the browser.** Only the attempt API's active projection: prompts, options, the
  student's saved answers, revisions, position and clock. No keys or explanations until the attempt
  is finished. The schema the browser checks is `src/features/attempts/attempt-view.ts`.
- **Timer.** `ExamCountdown` counts down from the server's `deadline` and `serverNow`, resyncs when the
  tab becomes visible again, and asks the server to finish at zero. The server decides; at or after the
  deadline it refuses saves and finalizes the last saved answers on the next read or finish.
- **Autosave** (`src/features/exams/exam-autosaver.ts`, wrapped by `use-exam-autosave.ts`). A choice is
  saved at once, text after a 1.2 s pause. One request per question is in flight; a reply confirms only
  the text it carried, so newer typing stays "unsaved" and is sent next. A revision conflict (another
  tab saved first) takes the server's revision and saves this tab's text. A failure keeps the text,
  says so under the answer, and offers „Опитай пак“; failed saves retry when the browser comes back
  online. The header shows one line for the whole exam: saved, unsaved changes, saving, or a failure.
- **Restore after refresh.** Unsaved text is mirrored to this tab's `sessionStorage` (never sent
  anywhere else) and removed once saved. After a refresh it comes back as unsaved, the student is told,
  and it is saved straight away. The attempt resumes at the stored position.
- **Leaving.** While anything is unsaved, the browser's own `beforeunload` prompt guards closing and
  reloading (its wording is the browser's, and some mobile browsers skip it), and links inside the
  site ask for confirmation. Nothing blocks leaving, and there is no promise that a closing tab saves:
  the clock and the saved answers live on the server. `/matura` shows „Продължи матурата“ for an
  unfinished exam started in this browser (`active-exam-record.ts`: attempt id, title and deadline in
  `localStorage`, a hint only; access still needs the cookie).
- **Submitting.** „Предай матурата“ opens `SubmissionReview` (counts, unanswered questions with links,
  explicit confirmation). Confirming first saves everything pending; if any save fails, nothing is
  submitted and the student can retry. Then the finish operation runs (safe to repeat) and the student
  goes to the result page.
- **Motion.** Focus tier (DESIGN.md §10.1): a question enters with at most `base` and `sm`, in the
  direction of travel; dialogs fade in. Nothing moves while a question is being read or answered.

## The result

`/rezultati/[attemptId]` (`src/app/rezultati/[attemptId]/page.tsx`, `src/features/results/components/`) is a
client page for the same cookie reason. It reads the finished attempt; an attempt still in progress goes back to
the exam, and one this browser cannot reach explains where results are kept (this browser, or „Моята история“).

- **Summary** (`result-summary.tsx`): points only from automatically checked tasks, out of their maximum, and the
  count of every outcome: correct, wrong or partly correct, unanswered, self-review, without automatic grading.
  Written work never gets a number. A plain note says the result is not an official grade. The points sit in the
  middle of a `ProgressRing` whose arc fills once within `base`; each outcome is a tile with an icon, a count and a
  label. The heading band also shows when the attempt was handed in, how long it took (`formatElapsed` in
  `outcome.ts`, a display only) and how many tasks it had. Visual notes: [student-flow-surfaces.md](student-flow-surfaces.md).
- **Review** (`result-review.tsx`): every task from the attempt's snapshot (later edits to a question do not change
  it), with the student's answer, the correct answer or accepted answers, points, the explanation, and for written
  work the self-review panel with the reference guidance and rubric. Filters: all, mistakes, unanswered, written.
  Outcomes come from `src/features/results/outcome.ts`; unanswered is never counted as wrong.
- **Study next**: once an attempt is finished the attempt API adds `related` to each question: published works and
  up to three published lessons per visible topic (`src/features/attempts/server/related-study.ts`). It reads the
  current public content, so nothing unpublished is linked.
- **Again** (`retry-exam.tsx`): the same variant as a new attempt if it is still published; this result stays.
  The save-progress prompt offers a visitor to keep the result in an account.
