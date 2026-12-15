# Exam pages (student side)

The public pages of the timed exam simulation. The backend they use is described in
[assessment-attempts.md](assessment-attempts.md); this document covers what the student sees.

| Route | File | Owns |
| --- | --- | --- |
| `/matura` | `src/app/matura/page.tsx` | Catalog of published, available curated exams (`listPublicExams`), with cursor paging through `?sled=`. Explains how written answers are assessed. Empty and error states. |
| `/matura/[examId]` | `src/app/matura/[examId]/page.tsx` | Instructions before starting: time, navigation, saving, submission, written self-review, access in this browser; provenance (classification, format verification, sources, check date). Unknown or unavailable exams are a 404. |
| Start | `src/features/exams/components/start-exam-panel.tsx` | Two-step start (the clock starts when the attempt is created). `POST /api/attempts` through `src/features/attempts/attempt-client.ts`, then the attempt page. |

Shared pieces:

- `src/features/exams/exam-presentation.ts`: Bulgarian labels for classification and verification, durations, points and counts.
- `src/features/exams/exam-paths.ts`: the URLs of the flow.
- `src/features/exams/components/reveal.ts`: the content-tier entrance (`@starting-style`, DESIGN.md §10.1). The main heading never animates.

The catalog never shows answer keys: it reads only the public catalog projection. Starting creates a
new attempt every time, so starting again never replaces an earlier result.

## Demo data

`npm run db:seed:demo -- --publish` also creates a `[ДЕМО]` exam with a conditional, invented
blueprint (six tasks, 30 minutes) so the flow can be tried locally. It is labelled as demo content in
its title, configuration session, and verification gaps.
