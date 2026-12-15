# Admin exam editor

Issues #100, #101, #102, #104 and #106. The editorial frontend for curated exams
(„Пробни матури“). It adds no new write path: every change goes through
`POST /api/admin/exams` (`save`, `publish`, `unpublish`), which authorizes, checks the
origin, validates and checks publication readiness. The server contracts are described in
[assessment-attempts.md](assessment-attempts.md#exam-preparation-and-publication).

## Where things live

| Part | File | Owns |
| --- | --- | --- |
| List | `src/app/admin/(editorial)/exams/page.tsx` | Search by title, status and target-year filters, 20 per page, readiness, edit/preview links |
| List filters | `src/features/admin/exam-list-filters.ts` | Reads `q`, `status`, `year`, `page`; builds links that keep them |
| List publish control | `src/features/admin/components/exam-publication-control.tsx` | Publish, confirmed unpublish, server reasons, `router.refresh()` on the same URL |
| Editor pages | `src/app/admin/(editorial)/exams/new`, `[id]`, `exam-editor-page.tsx` | Authorize, read configurations and topics, render the form |
| Editor form | `src/features/admin/components/exam-form.tsx` | Public details, configuration, totals; uses `useEditorialEditor("exam")` and `EditorFrame` |
| Configuration panel | `src/features/admin/components/exam-configuration-summary.tsx` | Blueprint summary; public sources apart from internal reviewer notes |
| Order and points | `src/features/admin/components/exam-question-list.tsx` | Ordered links, keyboard reorder, allocations, per-position blueprint hints |
| Question picker | `src/features/admin/components/exam-question-picker.tsx` | Searches the bank through `GET /api/admin/questions`; adds references only |
| Working state and rules | `src/features/admin/exam-draft.ts` | Editor state, save payload, points parsing, blueprint comparison, totals, problem grouping |
| Server reads | `src/features/admin/server/exam-editing.ts` | `listExams`, `listExamConfigurationChoices`, `readExamForEditor`, `readExamForPreview` |
| Preview | `src/app/admin/(editorial)/preview/exam/[id]/page.tsx`, `src/features/admin/components/exam-preview.tsx` | Saved exam with student controls and an editor-only key |

## Flow

`ExamForm → useEditorialEditor.save → POST /api/admin/exams { operation: "save" } → saveExamDraft →
transaction (replace links and allocations) → { record } or { error, message, fields } → form`

- **Readiness is never computed twice.** The list, the editor's publication panel and the preview all show
  `checkExamAvailability` problems for the saved version, the same check that publishing and public starts run.
  The editor's own hints (`checkPositions`, `pointsProblem`) only explain early what saving or publishing will
  report; the server stays authoritative.
- **Problems are placed where they belong.** Field paths from the server (`title`, `questions`, `questions.2`,
  `questions.2.points`) are shown under the field or the question row, and grouped and translated by
  `examProblemGroups` in lists.
- **The picker is outside the exam form.** `EditorFrame` renders it in its `aside` slot, so searching never
  submits or marks the exam dirty. It defaults to published questions; drafts can be shown but are marked as
  blocking publication. Adding a question stores only a bank reference; nothing is copied.
- **Order and points.** Every control is a button or a labelled input. After a move, focus stays on the moved
  question's control; a polite live region announces moves, additions and removals. „Попълни точките от
  разпределението“ copies the blueprint allocation into every position that has one.
- **Objective versus written.** Totals separate points the server grades automatically from written answers.
  Written answers show their blueprint allocation but are always labelled as having no automatic result.
- **Changed bank records.** A row is flagged when its bank question is a draft, or was edited after the exam
  was last saved (`question.updatedAt > exam.updatedAt`).
- **Published exams are read-only.** The form and picker are disabled until the exam is unpublished, which needs
  a second confirmation (in the editor and in the list). Existing attempts keep the versions they captured.

## Public versus internal information

The exam itself has public fields only: title, description, classification and attribution. They are grouped
under „Публична информация“. The configuration's sources and check date are public with a published exam; its
reviewer and verification gaps are internal and are shown in a separate dashed block labelled „Вътрешни бележки
(не се показват)“. Classification, verification and duration wording comes from the public
`src/features/exams/exam-presentation.ts`, so editors read the same labels as students. There is no internal notes field on an exam; adding one would be a schema change.

## Preview

`/admin/preview/exam/[id]` renders the saved draft with the shared student components (`QuestionNavigator`,
`MultipleChoiceAnswer`, `WrittenAnswer`). Questions are projected field by field, as for students; the key
(correct option, accepted answers, explanation, guidance and allocation) is shown only when the editor asks for it.
Answers live in component state only: no attempt is started, saved, graded or listed in results, and the timer
does not run. The page authorizes itself with `requireAdminPage()`, has `noindex` metadata, and every `/admin`
response is `private, no-store` with `X-Robots-Tag: noindex` (`next.config.ts`).

## Configurations

Editors pick an existing `ExamConfiguration`; there is no configuration editor yet. A new configuration is created
with `POST /api/admin/exams { operation: "configuration" }`. When none exist, the new-exam page explains that one
is needed first. A configuration whose blueprint fails the server's format checks is listed and marked invalid.

## Verification

- Unit: `src/features/admin/exam-draft.test.ts` (points, payload, blueprint comparison, totals, reorder, problem
  grouping) and `src/features/admin/exam-list-filters.test.ts`.
- Integration: `tests/integration/admin-exam-editing.test.ts` (authorization, configuration choices, search, status
  and year filters, pagination, readiness, editor state without keys, changed-question flag, preview projection,
  picker search route).
- Browser: `tests/browser/admin-exams.spec.ts` builds, orders, allocates and publishes an exam, previews it without
  creating an attempt, and unpublishes it from a filtered list, on desktop, mobile and tablet.
