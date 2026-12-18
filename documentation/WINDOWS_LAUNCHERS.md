# Windows launchers

`Setup.bat`, `Start.bat` and `Seed.bat` in the repository root are the official Windows workflow
(Clone → Setup.bat → Start.bat). They automate the same steps the README lists as npm commands; they add
no application code, no Docker and no system-wide changes.

## Where it lives

| File | Owns |
| --- | --- |
| [`Setup.bat`](../Setup.bat), [`Start.bat`](../Start.bat), [`Seed.bat`](../Seed.bat) | Thin entry points: pick PowerShell 7 if installed, else Windows PowerShell 5.1, bypass the execution policy for that one process, keep the window open on failure. |
| [`scripts/windows/common.ps1`](../scripts/windows/common.ps1) | Shared toolkit: terminal design, command runner, Ctrl+C handling, downloads, Node.js and PostgreSQL discovery, `.env.local` helpers, port checks. |
| [`scripts/windows/setup.ps1`](../scripts/windows/setup.ps1) | The eight setup stages. |
| [`scripts/windows/start.ps1`](../scripts/windows/start.ps1) | Checks and repairs, database, dev server, readiness wait, live log and keys. |
| [`scripts/windows/seed.ps1`](../scripts/windows/seed.ps1) | Content menu and before/after counts. |
| [`scripts/content-counts.ts`](../scripts/content-counts.ts) | Read-only JSON count of the content tables (total and published), used by Setup and Seed. |

The launchers call the project's own scripts (`scripts/local-database.ts`, `scripts/local-setup.ts`,
`scripts/admin-password.ts`, `scripts/seed-starter.ts`, `scripts/seed-demo.ts`) and Prisma's CLI. Database,
configuration and seed behaviour stays in those scripts.

## What each launcher does

**Setup** runs eight stages and skips whatever is already in place:

1. **System**: Windows build, PowerShell, disk space, OneDrive warning.
2. **Node.js**: Node.js 24 on PATH or project-local. A newer major is offered as is, or Setup downloads
   Node.js 24 into `.local/node-runtime/`, checked against nodejs.org's SHA-256 list.
3. **PostgreSQL**: PostgreSQL 18's `initdb`, `pg_ctl` and `postgres`, found in this order:
   - a folder you chose (`.local/launcher/settings.json`);
   - `PG_BIN_DIR`;
   - `.local/postgresql-runtime/pgsql/bin`;
   - PATH;
   - `Program Files\PostgreSQL\18`.

   If none is found, Setup can download the portable EnterpriseDB binaries (server tools only, no service),
   or take a folder you type.
4. **Dependencies**: `npm ci` only when `package-lock.json` changed since the last install, recorded as a hash.
   Its postinstall script generates the Prisma client.
5. **Database**: starts the project-local cluster (127.0.0.1:55432, created on first run) and applies
   committed migrations to it with `prisma migrate deploy`.
6. **Configuration**: `setup:local` adds missing `.env.local` values and the local editor password. Two
   optional extras:
   - your own administrator email, with a password shown once;
   - Google sign-in: the client secret is typed masked and never logged.

   It also asks which database the site uses: **local** (default) or the team's **shared development
   database** (Neon). For shared, the pooled and direct connection strings are typed masked, checked with
   `db:use -- check`, stored as `SHARED_DATABASE_URL`/`SHARED_DIRECT_URL` and activated with
   `db:use -- shared`; its merged migrations are then applied (see
   [DATABASE.md](DATABASE.md#shared-development-database-neon)).
7. **Study content**: offers the starter content only when the local database has no authors. Seeds never
   reach the shared database.
8. **Verification**: Next.js, Prisma client, a local database query, which database the site uses, and
   port 3000.

**Start** checks the tools and `.env.local`, offering to run Setup if this copy is not set up. It then
repairs what it can:

- dependencies, after a pull changed the lockfile;
- the Prisma client, after a schema change;
- `.env.local` values that are missing;
- migrations that are pending.

It starts the local database if needed and runs `next dev`. When the site uses the shared database, Start
leaves the local one alone, checks the shared migrations, and applies them only through `db:deploy`'s
merged-into-main rule; if that refuses (a branch with a new migration), it warns and starts anyway. If port 3000 belongs to another program, it uses the
next free port and passes matching `SITE_URL`/`BETTER_AUTH_URL` to the server only. If it is this copy
already running, Start offers to open it or restart it. It waits for a real HTTP answer, opens the browser,
then shows the live log.

Keys: **O** open the site, **A** open the admin sign-in, **R** restart, **C** clear, **Q** or **Ctrl+C** stop.
On stop it ends the server and, if Start started it, the database. The server runs in a kill-on-close job
object, so closing the window ends it as well.

**Seed** offers four sets:

- the starter content, published (recommended) or as drafts;
- the demo records, as drafts or published.

It runs the matching seed script, reports created and skipped records, and prints a before/after table.
Existing records are matched by slug and never changed. Seed always writes to the local database, and says
so when the site is set to the shared one.

## Guarantees

- **No destructive operations.**
  - Nothing resets the database or deletes records.
  - `.env.local` only gains missing names. Changing an existing value always takes an explicit answer
    (adding your admin email, entering Google credentials).
  - A migration that failed or drifted stops the launcher with an explanation. It never runs `db:reset`.
  - The shared database only receives migrations merged into `main`, never a reset, seed or test.
- **No system changes.**
  - The execution policy is bypassed for the launched process only.
  - PATH and `PG_BIN_DIR` are set for child processes only.
  - No administrator rights, services or registry entries.
- **No hidden waiting.** Spinners and progress bars run only while a real process or download runs. The
  readiness wait polls the site itself.
- **Secrets stay out of the logs.** Generated passwords, shared database URLs and the Google secret are not written to
  `.local/logs/`. The editor password stays in the gitignored `.local/editor-sign-in.txt`.

## Paths with Cyrillic or spaces

The scripts never use the current directory; every path comes from the script's own location.

PostgreSQL on Windows and `tar.exe` open files through the ANSI code page, so `initdb`, `pg_ctl` and
`tar` fail in a folder
whose name has characters outside it (for example Cyrillic on an English Windows). The launchers therefore
give those programs an ASCII path to the same folder:

- its 8.3 short name;
- or, where short names are disabled, a directory junction in `%LOCALAPPDATA%\BGMatura\paths\`.

Running `npm run db:start` directly in such a folder still fails; use the launchers there.

## Switches (for automation and testing)

| Launcher | Switches |
| --- | --- |
| `Setup.bat` | `-Yes` accept every default without asking (never starts the site), `-NoPause` |
| `Start.bat` | `-NoBrowser`, `-Port <n>` first port to try, `-ExitWhenReady` stop as soon as the site answers |
| `Seed.bat` | `-Content starter\|starter-draft\|demo\|demo-published` skip the menu, `-NoPause` |

Exit codes: 0 success, 1 failure, 130 stopped with Ctrl+C. Setup exits with 10 when you chose to start
the site, and the .bat file then runs Start. Start exits with 11 when you chose to run Setup, and the .bat
file then runs Setup.

## Troubleshooting

| Message | Fix |
| --- | --- |
| Port 55432 is used by another PostgreSQL | Another BG Matura copy runs its database. Stop it (its Start window, or `npm run db:stop` there). |
| The local database has a failed or changed migration | A decision is needed: fix the migration, or reset the **local** database with `npm run db:reset` (deletes local data). |
| The shared database is missing migrations that this checkout has | Your branch adds a migration not yet merged into `main`. Develop it on the local database (`npm run db:use -- local`); it reaches the shared one after the merge. |
| The shared database has migrations this checkout does not have | Pull `main` (`git pull`). |
| A file in node_modules is locked | Close editors, terminals and running copies, then run Setup again. |
| The PostgreSQL 18 programs do not run | Install the Microsoft Visual C++ Redistributable (x64). |
| Colours or symbols look wrong | Use Windows Terminal (default on Windows 11). The classic console gets a simpler symbol set automatically. |

Every run writes a full log to `.local/logs/<launcher>-<time>.log` (the 15 most recent are kept), and
Start writes the server output to `.local/logs/server-<time>.log`.
