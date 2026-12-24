# Starter study content

Issue #231. A first, substantial content set so that every public page has real material
during development: authors, works, language lessons, topics, practice questions, and two
mock exams.

> **The content is AI-drafted and must be rechecked by an editor before launch.** Every
> fact, rule, answer key, and explanation needs a human check. The project owner decided
> that during development it may be published straight away (see "Review status" below).

## Where it lives

| Part | File | Owns |
| --- | --- | --- |
| Shapes and id helper | `prisma/starter-content/types.ts` | Data types; `starterQuestionId(number)` |
| Authors | `prisma/starter-content/authors.ts` | 17 programme authors with context and life years |
| Works | `prisma/starter-content/works.ts` | 28 works with summary, themes, characters, ideas, interpretation |
| Topics | `prisma/starter-content/topics.ts` | Language topic tree; the nine literature themes of the "Диалогични прочити" module |
| Lessons | `prisma/starter-content/lessons.ts` | 11 language lessons in the structured lesson format |
| Questions | `prisma/starter-content/questions.ts` | 98 questions; number ranges group them by kind |
| Exams | `prisma/starter-content/exams.ts` | One conditional exam configuration and "Пробна матура 1/2" |
| Seeding | `prisma/starter-content/seed.ts` | Turns the data into records; idempotent |
| Command | `scripts/seed-starter.ts` | `npm run db:seed:starter [-- --draft]` |
| Checks | `prisma/starter-content/starter-content.test.ts` | Unique slugs/ids, valid years, existing correct options, publication rules, exam slots |

## How seeding works

- Only the project-local development database is reachable: like the demo seed, the script
  takes its connection from the local credential file and never reads `DATABASE_URL`.
- Authors, works, topics, and lessons are matched by slug; questions, the exam
  configuration, and exams by fixed UUIDs (questions share the prefix `5e1ec7ed-`). An
  existing record is skipped, never updated, so reruns create nothing new and keep editors'
  changes. One exception: a mock exam that still has the description seeded before #291, word
  for word, gets the current one.
- Questions are created as drafts with provenance and topic/work links, then published in the
  same transaction, so the database checks apply exactly as for an editor.
- Exam points come from the blueprint slot at each position; the unit test checks that
  every question's type and points fit its slot.

## Review status

- Provenance: origin `ORIGINAL`, editor `Чернова (AI)`, and a note that the content must be
  rechecked before launch.
- Published (default): publishing requires a recorded review, so the review entry names the
  seed itself (`Начално съдържание (AI), да се провери преди старт`), never a real editor.
- `--draft`: every record is a draft and every question is `UNREVIEWED`, ready for the
  editorial workflow.

## Mock exams

Both exams use one `CONDITIONAL` configuration modelled on the 20 May 2026 exam recorded in
[EXAM_BLUEPRINT.md](../EXAM_BLUEPRINT.md): parts of 60, 60, and 120 minutes, 41 tasks,
37 + 33 + 30 = 100 points, no passing threshold. Its `gaps` list the simplifications: points
per open task are approximate, multi-part open tasks are reduced to one short answer,
literature tasks use programme works instead of unseen texts, and written tasks are
self-reviewed because the official criteria were not found.

## What an editor should check first

- Programme coverage: the author and work list follows the 11th–12th grade programme as
  far as it was known when drafting; compare it with the current МОН curriculum.
- Facts: years (only undisputed ones are set), characters, and plot details in works.
- Language rules in lessons and answer keys, especially punctuation.
