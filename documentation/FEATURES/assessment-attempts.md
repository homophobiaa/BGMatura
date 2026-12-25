# Assessment backend

The assessment APIs support anonymous practice, curated exam sets, and timed
exam submission. The question bank and existing graders are shared by both
modes. The practice pages ([practice](practice.md)), exam pages ([exam pages](exam-pages.md)) and admin exam
editor ([admin exam editor](admin-exam-editor.md)) are built on them.

## Ownership and recovery

**Decision (#4): an anonymous attempt is owned by a per-attempt browser capability; an account is an optional
extra.** This is the settled policy for practice, exams and results, not a placeholder.

| Question | Decision |
| --- | --- |
| What proves ownership | Each start creates a fresh attempt and a separate 256-bit random token. PostgreSQL stores only its SHA-256 digest (`Attempt.ownerDigest`). The token travels only as an HttpOnly, SameSite=Lax cookie scoped to that attempt's API path (Secure on HTTPS); never in a URL, a JSON body or script-readable storage. |
| What is checked | Every read and write needs the attempt ID **and** the matching cookie, or a signed-in student the attempt is linked to (`Attempt.userId`, see below). Missing, wrong, forged and expired credentials all get the same 404, so responses do not reveal which attempts exist. Sequential or guessable IDs are never access control. |
| Refresh and recovery | Answers are saved on the server as the student works, so a refresh, a closed tab or a crash in the same browser resumes exactly where they were. An active exam keeps its server deadline across refreshes. |
| Sharing | Sharing a link does not share access: the recipient has no cookie and gets the 404. A student who wants their results on another device signs in (below). |
| Expiry | Anonymous access ends 30 days after start (`accessLifetimeSeconds`), without renewal. The retention job then deletes attempts never linked to an account (#146, [student privacy](student-privacy.md)). |
| Lost cookies or another browser | The attempt cannot be recovered and the student starts a new one; the page says so plainly. There is deliberately no recovery by email or code, since that would need contact details or a second secret to protect. |
| Data kept | The attempt, its question snapshots and answers, timestamps and the token digest. No name, email, IP address, device fingerprint or profile. |
| Optional account | A signed-in student can claim an attempt (`operation: "claim"`, which needs that attempt's own cookie). The cookie keeps working; claiming only adds `userId`, so the result is also readable from „Моята история“ on any device until the student deletes their account ([student sign-in](student-sign-in.md)). Nothing in practice or exams requires signing in. |

Set `SITE_URL` to the application's HTTPS origin on hosted deployments.
POST handlers require the exact configured Origin. Loopback HTTP is allowed
for development, and local production builds use an explicit loopback
`SITE_URL`. Attempt, catalog API, and admin API responses are private,
no-store, and noindex. Admin exam writes also require the existing Better
Auth admin session and admin mutation origin.

## Exam preparation and publication

- `ExamConfiguration` stores an immutable version keyed by target year,
  session, and version. Its format-1 blueprint contains ordered sections,
  each with a duration and ordered groups of question types, counts, and
  per-item points. It also records public sources, reviewer, check date,
  verification gaps, and an optional documented passing threshold. New
  rules require a new version. The backend does not assume a fixed official
  question count, duration, or points total.
- `Exam` references a configuration and contains ordered bank links with
  exam-specific allocations. An editor can save an incomplete draft.
  Editing replaces the links and allocations in one transaction, using
  `expectedUpdatedAt` to reject stale edits. Published sets must be
  unpublished before editing.
- Publication checks order, section composition, allocations, question
  availability, explanations, guidance, review, attribution, and published
  topic ancestry. Conditional configurations support clearly classified
  practice material. The official past paper classification requires an
  editor-verified blueprint, attribution, and official source provenance for
  all linked questions. The API makes no official equivalence or passing
  claim. There is no automatic seed for the 2027 blueprint.
- Catalog reads and new starts check availability again. Unpublishing an
  exam or one of its required questions blocks fresh starts and removes it
  from the public catalog. Existing attempts retain the versions, order,
  allocation, and deadline they captured. Section durations determine the
  aggregate countdown. Per-section locking is a separate interface policy.

## Start, save, and submit

| Operation | API |
| --- | --- |
| Start | `POST /api/attempts` with `{ mode: "practice", topicIds?, workIds?, size? }` or `{ mode: "exam", examId }`. Returns 201 with `{ id }` and sets the cookie. |
| Restore | `GET /api/attempts/{id}` returns ordered prompts, persisted answers, position, state, clock data, and allowed feedback. |
| Save | `POST /api/attempts/{id}` with `{ operation: "save", answer, expectedRevision }`. Revisions begin at zero, independently per question. |
| Navigate | POST to the same route with `{ operation: "position", position, expectedPosition }`. Positions are zero-based. |
| Finish | POST to the same route with `{ operation: "finish" }`. The final result uses previously saved answers. |
| Browse | `GET /api/exams?after={cursor}` and `GET /api/exams/{id}`. Advance using `next` when present. The cursor represents the last checked published row, so a page can contain fewer results if some sets are unavailable. |
| Edit | `POST /api/admin/exams` accepts `configuration` with a `configuration` object, `save` with a `draft`, or `publish` / `unpublish` with an `id` as its `operation`. `GET /api/admin/exams/{id}` reads a draft. |

Practice selects up to ten published questions linked directly to the chosen
published topic, ordered by creation time and ID. An empty selection returns
a useful 409. Starts capture the ordered question versions and write the
attempt atomically. Each successful start creates an independent attempt,
including a retry after a lost start response.

A start runs as a repeatable-read transaction: it sees one consistent version of
the exam and its questions, and starts do not abort each other, so a whole class
can press start together (#318). Only starts that store the same new question
snapshot can collide; the later one is retried and reuses the stored snapshot.
Starts queue up to 10 seconds for a free database connection.

Answers use the existing `SubmittedAnswer` variants and text limits. A
practice answer is final once graded. Repeating the same saved value
acknowledges the existing response. Exam drafts may be replaced or cleared
with the current revision. An old revision cannot overwrite newer data.
Unsent text lives only in the calling UI. Flush pending saves before manual
submission if they should count.

All operations on an attempt acquire the same PostgreSQL row lock. The
database clock is sampled after the lock is acquired. An exam save is
eligible strictly before its stored deadline. At or after the deadline the
server rejects saves and finalizes the previously saved drafts on the next
owner read or finish request. This works after the browser closes or goes
offline. Concurrent finishes reuse the same saved result. Finalization
writes grades and the state change together, so a failure leaves the attempt
available for retry.

Practice exposes feedback once that question is answered. Active exams
expose only safe prompts and the student's drafts. Completed attempts use
the captured question versions for review. The summary counts answered and
unanswered items, correct and incorrect objective answers, ungraded answers,
and self-review separately. Its maximum includes scoreable unanswered items
and excludes written and ungradable answers. It is an objective-only score,
with no inferred written score, official grade, or passing prediction.

## Exam state transitions

An exam attempt has three states (`AttemptState` in `prisma/schema.prisma`). Every
transition happens inside `withOwnedAttempt`, which takes the attempt's row lock and only
then samples the database clock (`databaseClock`), so a request that waited for the lock is
judged by the time it actually runs.

| From | Event | To | What is written |
| --- | --- | --- | --- |
| (none) | `startExam` | `ACTIVE` | Attempt, ordered `AttemptQuestion` rows with captured snapshot and point allocation, `deadline = startedAt + Σ section minutes`, `accessUntil = startedAt + 30 days` |
| `ACTIVE` | save before `deadline` | `ACTIVE` | One answer, `revision + 1`, `savedAt`. No evaluation |
| `ACTIVE` | save at or after `deadline` | `ACTIVE` | Nothing; `409 closed` |
| `ACTIVE` | finish before `deadline` | `SUBMITTED` | Evaluations of saved answers, `result`, `completedAt = now` |
| `ACTIVE` | any owner read or finish at or after `deadline` | `EXPIRED` | Same as submit, but `completedAt = deadline` |
| `SUBMITTED` / `EXPIRED` | finish or read again | unchanged | Nothing; the stored result is returned |

Finalization (`finalizeLocked` in `session.ts`) grades every saved answer and writes the
evaluations, the summary and the state change in the same transaction. If any part fails,
the attempt stays `ACTIVE` and the next request retries it. There is no background job: an
exam left open past its deadline is finalized the next time its owner opens it, using only
answers saved before the deadline. Practice has no deadline and is graded per answer.

### Snapshot boundary

Everything that affects a finished result is fixed at start: the question versions
(`QuestionSnapshot`, see [question-snapshots.md](question-snapshots.md)), their order, the
exam's point allocation, the configuration version, and the deadline. Later edits,
re-ordering, re-allocation, or unpublication of the exam or its questions block new starts
and never change an existing attempt's review or result.

### Honest scoring

`summarizeAttempt` (`src/features/attempts/server/result.ts`) stores the summary with
`scoringBasis: "objective-only"`. Earned points and `objectiveMaximumPoints` come only from
`scored` evaluations plus the allocation of unanswered objective items. Written answers are
counted as `selfReview` or `ungraded` and carry no points, so the page never shows a total
out of the official 100 points or a pass/fail prediction. Point sums use hundredths to
avoid floating-point drift.

## Result access

The result page `/rezultati/{attemptId}` (`src/app/rezultati/[attemptId]/page.tsx`) renders
no attempt data on the server. `ExamResult` reads `GET /api/attempts/{id}` in the browser,
where the attempt cookie travels, and returns an active attempt to its exam page.

- The read succeeds only for the attempt's own token (until `accessUntil`) or for the
  signed-in student it is linked to.
- An unknown ID, a malformed ID, another attempt's token, a forged token and no token all
  get the same `404` body, so the response does not reveal which attempts exist.
- An active exam's response carries prompts and the student's drafts only: no evaluation,
  explanation, correct option, accepted answers, guidance or result.
- Recovery limits: clearing cookies, another browser, or 30 days after start make an
  anonymous result unreachable. A result claimed by a signed-in student stays readable
  through „Моята история“ from any device.

## Implementation and checks

The main entry points are
[`start.ts`](../../src/features/attempts/server/start.ts),
[`session.ts`](../../src/features/attempts/server/session.ts),
[`result.ts`](../../src/features/attempts/server/result.ts),
[`persistence.ts`](../../src/features/attempts/server/persistence.ts),
[`editorial.ts`](../../src/features/exams/server/editorial.ts), and
[`catalog.ts`](../../src/features/exams/server/catalog.ts).

| What is verified | Where |
| --- | --- |
| Summary arithmetic, mixed exams, no written score | `src/features/attempts/server/result.test.ts` |
| Ownership, revisions, deadlines, concurrent finishes, rollback, lock-then-clock, unpublication | `tests/integration/assessment-attempts.test.ts` |
| Uniform 404s for result probes, no keys before finalization, results stable after exam edits | `tests/integration/assessment-attempts.test.ts` („protected exam results“) |
| Results stable after question edits | `tests/integration/question-snapshots.test.ts` |
| Account-linked access | `tests/integration/attempt-claim.test.ts`, `tests/integration/student-history.test.ts` |
| Admin-only exam writes and previews | `tests/integration/admin-student-boundary.test.ts`, `tests/integration/admin-exam-editing.test.ts`, `tests/browser/admin-exams.spec.ts` |
| Autosave and submission UI | `src/features/exams/exam-autosaver.test.ts`, `src/features/exams/components/SubmissionReview.test.tsx` |
| Full exam in a browser: refresh, save and submit failures with retry, duplicate submits, expiry while away, no keys in the page | `tests/browser/exam.spec.ts` |



The main entry points are
[`start.ts`](../../src/features/attempts/server/start.ts),
[`session.ts`](../../src/features/attempts/server/session.ts),
[`editorial.ts`](../../src/features/exams/server/editorial.ts), and
[`catalog.ts`](../../src/features/exams/server/catalog.ts).
Run the checks with the isolated test database:

```sh
npm test
npm run db:test:start
npm run test:integration -- tests/integration/assessment-attempts.test.ts
npm run test:e2e -- tests/browser/exam.spec.ts
```

## Linking an attempt to a student account (optional)

An account is optional. An attempt is always owned by its anonymous token (the per-attempt cookie); `Attempt.userId` is an extra, nullable link.

- **At start.** When a signed-in student starts practice or an exam, the attempt is linked to them. Having no account, or sign-in being unavailable, never blocks starting.
- **Claiming.** `POST /api/attempts/{id}` with `{ "operation": "claim" }` links an attempt to the signed-in student. It needs the attempt's own cookie, so only the browser that started it can claim it. The cookie is scoped to the one attempt's path, so claiming is per attempt, not "everything in this browser at once": the page that shows an attempt (or the save-progress prompt, #199) calls it while signed in.
- **Idempotent.** Claiming again as the same student succeeds and changes nothing.
- **Other accounts.** An attempt already linked to another account answers "not found" to a second account on the same browser, so nothing about the first account leaks.
- **Not signed in.** `claim` answers `401`, and nothing is linked.
- **The token keeps working.** Claiming never removes browser access; the original browser can still read and answer the attempt until its 30-day access ends.
- **Deleting an account.** `onDelete: SetNull` detaches the attempts instead of deleting them; what deleting a profile should do with results is decided in #198.

Tests: `tests/integration/attempt-claim.test.ts`.
