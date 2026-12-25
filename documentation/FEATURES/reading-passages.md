# Reading passages

A passage is a text or table that one or more questions refer to (#273). It is written, reviewed and
published once, and shown beside every question that uses it.

## Where things are

| Part | File |
| --- | --- |
| Tables `Passage`, `QuestionPassage` | `prisma/schema.prisma`, [DATABASE.md](../DATABASE.md#reading-passages) |
| Public shape, grouping rules | `src/features/passages/passage.ts` |
| Student panel | `src/features/passages/components/passage-panel.tsx` |
| Saving and publishing | `src/features/passages/server/passage-editorial.ts`, behind `POST /api/admin/passages` |
| Editor pages | `/admin/passages`, `/admin/preview/passage/[id]`, `src/features/admin/components/passage-form.tsx` |

## Rules

- The content is [structured learning content](learning-content.md), never HTML.
- It can show one [image](content-images.md), above the text. A diagram also needs its data as a table.
- A question has any number of passages in a fixed order, all of its own subject.
- Publishing a passage needs text, an editor, credit for adapted or official material, and a confirmed review.
- A question can be published only after its passages. Unpublishing a passage keeps the links but takes its
  questions out of new practice sessions, and makes an exam that uses them unavailable, as with an unpublished work.
- Students receive only the title, content and public credit. The passage is visible before the answer, so
  editors must keep answers out of it; the form says so.

## In an attempt

When an attempt starts, each question's passages are captured in its
[snapshot](question-snapshots.md), so later edits never change a started attempt. The attempt response lists
every passage once in `passages`, and each question names its own in `passageIds`.

Practice moves questions on the same passages next to the first of them, so each text is read once. An
exam keeps the order the editor chose. Consecutive questions on the same passages count as a group:

- While answering, the panel says which questions it belongs to and stays as the student left it, open or
  folded, for the whole group. It is beside the question on a wide screen and above it on a phone.
- In a result, each group shows its passages once, folded.

## Tests

`src/features/passages/**/*.test.ts(x)`, `tests/integration/passages.test.ts` and `tests/browser/practice.spec.ts`.
All of them use synthetic texts.
