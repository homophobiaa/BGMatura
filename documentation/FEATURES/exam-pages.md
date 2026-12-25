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

## Past papers as partial exams

Part 1 of an official past paper is an ordinary exam (#281): classification `OFFICIAL`, a `VERIFIED` configuration with
one section for that paper's year and session, and the paper itself as the source. The pages say „само част от матурата“ by
themselves. The tasks are references to bank questions, so the same task is also in practice. What was read from the
papers is in [EXAM_BLUEPRINT.md](../EXAM_BLUEPRINT.md#part-1-of-three-past-papers).

Before one is published: every key is compared with the ministry's, `checkExamAvailability` reports no problem, and the
exam is completed once with the official answers (all automatic points) and once with wrong ones (none). New exams are created
in the development database first and then, with the same ids, in production.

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
- **The desk** (#303, `.exam-desk` in `assessment-surfaces.css`). The site header and footer are hidden while an exam is
  on the screen. The sticky bar holds the time, the save state and, on a narrow screen, the button that opens the list
  of tasks as a sheet (Escape, the backdrop or a chosen task closes it). `exam-tasks.tsx` shows every task under its
  part (`exam-parts.ts`; the parts come from the blueprint as `configuration.parts` in the attempt API). A filled box
  has an answer; „Към следващата без отговор“ goes to the next empty one.
- **Marks.** „Отбележи за по-късно“ is the student's own reminder (`exam-marks.ts`): `localStorage` of this browser only,
  never sent, no effect on the result, removed when the exam is handed in. The submission review lists marked tasks.
- **Motion.** Nothing moves while a question is being read or answered. A new task simply takes the place of the last.

## The result

`/rezultati/[attemptId]` (`src/app/rezultati/[attemptId]/page.tsx`, `src/features/results/components/`) is a
client page for the same cookie reason. It reads the finished attempt; an attempt still in progress goes back to
the exam, and one this browser cannot reach explains where results are kept (this browser, or „Моята история“).

- **Summary** (`result-summary.tsx`): points only from automatically checked tasks, out of their maximum, the count of
  every outcome, and a box per task under its part that opens the review of that task. Written work never gets a number,
  and a note says the result is not an official grade. Behind the paper the sun of `SunriseLandscape` climbs as high as
  the share of points while the number counts up.
- **By topic** (`topic-results.tsx`, `resultsByTopic` in `outcome.ts`): right and all checked tasks per topic, most
  mistakes first. The three topics with most mistakes come first as „Какво да учиш сега“ with their lessons, the works
  behind the mistakes, and a practice. A task with two topics counts in both; written work does not count.
- **Review** (`result-review.tsx`): every task from the attempt's snapshot (later edits to a question do not change
  it), with the student's answer, the correct answer or accepted answers, points, the explanation, and for written
  work the self-review panel with the reference guidance and rubric. The full list is closed rows; the filters
  (mistakes, unanswered, written) show their tasks open. Unanswered is never counted as wrong.
- **Study next**: once an attempt is finished the attempt API adds `related` to each question: its visible topics, published works and
  up to three published lessons per visible topic (`src/features/attempts/server/related-study.ts`). It reads the
  current public content, so nothing unpublished is linked.
- **Again** (`retry-exam.tsx`): the same variant as a new attempt if it is still published; this result stays.
  The save-progress prompt offers a visitor to keep the result in an account.

## Shared pieces

- `FinishedResult` (`src/features/results/components/finished-result.tsx`) is the whole result page. `ExamResult` loads it after
  an exam; `/istoriya/[id]` shows it again from the student's account with `saved`, without the offer to sign in.
- `PaperScene` (`src/features/scenes/components/paper-scene.tsx`) is a landscape with one sheet on it: the start of an exam,
  `/vhod`, the not-found and error pages (`wide-lost`, a crossroads at night), and a result that cannot be opened.
