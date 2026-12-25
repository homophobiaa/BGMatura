# Backup and recovery

How BG Matura's data is backed up, how to restore it, and how restores are rehearsed. Hosting is Vercel + Neon
([HOSTING.md](HOSTING.md)). Production has **not been provisioned yet**, so the provider steps below are the
procedure to follow once it is. The local tooling is implemented and tested.

## What needs protecting

| Data | Where | Loss impact |
| --- | --- | --- |
| Published and draft educational content, questions, exams | `Author`, `Work`, `Topic`, `Lesson`, `Question*`, `Exam*` | Editorial work lost; can be re-entered, but slowly |
| Question snapshots | `QuestionSnapshot` | Completed attempts lose their meaning (they reference snapshots) |
| Attempts and results | `Attempt`, `AttemptQuestion` | Students lose saved progress and results |
| Accounts and sessions | `AuthUser`, `AuthAccount`, `AuthSession` | Students and editors must sign in again; administrators need new passwords |
| Migration history | `_prisma_migrations` | Future `db:deploy` cannot tell what is applied |

Rate-limit and verification rows are disposable. Everything else should be restored together, from one point in
time, because attempts reference snapshots and exams.

## Two layers of backup

1. **Provider point-in-time restore (primary).** Neon keeps a history of every write for the project's restore
   window and can restore a branch to any moment inside it, or create a new branch from a past moment. The window
   depends on the plan; check the current value on [Neon's pricing page](https://neon.com/pricing) before launch
   and record it below. The free plan's window is short (hours, not days), so production should use a paid plan.
2. **Logical backups (secondary, independent of the provider).** `npm run db:backup` runs `pg_dump` against
   `DATABASE_URL` and writes a compressed custom-format file. Take one before every production migration and on a
   regular schedule, and keep them outside Neon, so a provider-side or account problem cannot destroy both copies.

| Setting to record at launch | Value |
| --- | --- |
| Neon plan and restore window | _to fill in at provisioning (#148)_ |
| Logical backup schedule and storage location | _to fill in at provisioning_ |
| Recovery owner (who may run a production restore) | The project owner. Nobody else holds production database credentials. |

## Restoring

Never restore over production in place as a first step. Restore **next to it**, check, then switch.

**From Neon history (most incidents: a bad migration, a mistaken bulk edit or deletion):**

1. In the Neon console, create a branch from production **as of a time just before the incident**.
2. Point a local checkout at the new branch's URL and check it: `npm run db:status` (migrations), then open the
   site locally against it and look at the affected content and a few attempts.
3. Either copy the lost rows back into production with reviewed SQL (small incidents), or make the restored branch
   the production branch and update `DATABASE_URL` / `DIRECT_URL` in Vercel, then redeploy (large incidents).
4. Writes made to production after the restore point are lost in the second case. Decide that knowingly, and note
   the time range in the incident record.

**From a logical backup (provider unavailable, restore window exceeded):**

1. Create an empty database (a new Neon branch or project, or any PostgreSQL 18).
2. `pg_restore --no-owner --no-privileges --exit-on-error --dbname <new database> <file>`, with the connection
   given through `PG*` environment variables rather than on the command line.
3. Run `npm run db:restore:drill -- --dump <file>` locally first if there is any doubt about the file (see below).
4. Point `DATABASE_URL` / `DIRECT_URL` at the new database and redeploy.

**After any restore:** sessions in the restored data may be old; ending them all (`DELETE FROM "AuthSession"`) is
safe and makes everyone sign in again. Administrators' passwords come back with the data; reset any that were
changed after the restore point with `npm run admin:password`.

## Rehearsing a restore: `npm run db:restore:drill`

`scripts/restore-drill.ts` proves that backups restore. It only ever restores into a throwaway database
(`bgmatura_restore_drill_<random>`) on the **project-local** development cluster, and drops it afterwards.

- **Without arguments:** backs up the local development database, restores it, and compares **every table row for
  row** (count plus a hash of the contents) with the source. Both come from one exported snapshot, so the result is
  exact even while the dev server is writing.
- **With `--dump <file>`:** restores the given backup (for example a production backup copied to a secure machine)
  and runs the consistency checks only.
- **Consistency checks, both modes:** no unfinished or rolled-back migrations; every submitted attempt has a stored
  result and completion time; every attempt's question positions are contiguous.
- `--keep` leaves the scratch database for inspection.

The drill was run on 2026-12-16 against the development database (21 tables, including 13 attempts and 238 attempt
questions): it passed in under a second. As a check that it can fail, deleting one row from the restored copy made
it fail and name the table. Run it after schema changes and before launch; at launch, run it with `--dump` against a
real production backup.

## Migrations and rollback

Prisma migrations only go forward. A deployment can be rolled back in Vercel, but that **does not undo a database
migration**. Therefore:

- Take `npm run db:backup` immediately before `npm run db:deploy` on production.
- Prefer additive migrations (new columns and tables) that the previous app version still works with, so rolling
  back the app is safe without touching the database.
- If a migration is wrong, fix it with a new, reviewed forward migration. Restore from Neon history or the backup
  only when data was damaged, following the steps above.

## Secrets and student data in backups

- Backup files contain student accounts (name and email), attempts and password hashes. Store them encrypted, with
  access limited to the recovery owner, and delete them when they are no longer needed. Restoring an old backup
  can bring back data that a student has since deleted (#198); after such a restore, re-apply deletions made since
  the backup time.
- `db:backup` and the drill pass credentials to `pg_dump` / `pg_restore` through `PG*` environment variables, never
  on the command line, so they do not appear in process listings or shell history.
- `db:backup` always checks the server certificate. On Windows it gives `pg_dump` Node's list of trusted roots, because
  PostgreSQL's Windows tools cannot read the system's own list.
- Local backups go to `.local/backups/`, which Git ignores. Never commit a backup or attach one to an issue.
