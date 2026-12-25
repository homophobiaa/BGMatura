# BG Matura

A Bulgarian-language platform for preparing for the 12th-grade Bulgarian language and literature matriculation exam — **ДЗИ по БЕЛ**.

BG Matura brings study material, interactive practice, timed exam simulations, and clear explanations into one place. The core student experience is planned to be free and available without registration.

**Learn → Practice → Simulate an exam → Review mistakes.**

## Project status

The complete student and editor experience runs locally:

- **Learning:** literature catalog with search, filters and a timeline; author and work pages; Bulgarian language
  topics and lessons; site-wide search (`/tarsene`).
- **Practice** (`/testove`): topic-based questions graded on the server, with explanations and links back to lessons.
- **Mock exams** (`/matura`): timed, autosaved, recoverable, one-click submission, and a result page with review.
- **Optional student accounts** (Google): saved results history, profile, account deletion and data retention.
- **Administration** (`/admin`): editors for authors, works, topics, lessons, questions and exams, with previews,
  publication rules and a dashboard. Administrators sign in with a password or, once configured, Google.
- **Quality:** unit, database-integration and browser tests (including accessibility, motion and security headers)
  run in CI.

Starter content (17 authors, 28 works, 11 lessons, 98 questions, 2 mock exams) is available with
`npm run db:seed:starter`. It is drafted for development and will be replaced by teacher-supplied content (#283).
Not done yet: real Google credentials (#203), production deployment (#148) and the launch checks (#150). The current plan
is in [`.claude/PROJECT_DIRECTION.md`](.claude/PROJECT_DIRECTION.md) §12.

The planning target is a usable release ahead of the May 2027 exam period.

## Features

- **Literature catalog:** authors, works, summaries, themes, characters, and interpretation notes.
- **Bulgarian language lessons:** exam-relevant rules, explanations, and examples linked to practice.
- **Interactive practice:** topic-based questions with immediate feedback and meaningful answer explanations.
- **Practice matura:** curated exam sets with a timer, question navigation, and feedback after submission.
- **Results and review:** submitted answers, scored points, explanations, and links back to relevant lessons.
- **Admin panel:** authenticated tools for creating, reviewing, and publishing lessons, questions, and exams.

Practice and exams use a shared question bank and grading foundation. Objective answers are graded on the server. Essays and extended responses receive reference guidance and an explicit self-review or ungraded status; they are not presented as a complete official exam score.

## Technology direction

| Area | Technology |
| --- | --- |
| Application | Next.js App Router, React, TypeScript |
| Database | PostgreSQL |
| ORM | Prisma |
| Styling and UI | Tailwind CSS, shadcn/ui, Lucide |
| Input validation | Zod |
| Forms | React Hook Form where appropriate |
| Server behavior | Server Components, Server Actions, and Route Handlers |

One full-stack application owns the public experience and administration. Database access, authorization, and authoritative grading stay on the server. Managed hosting is selected as Vercel plus Neon PostgreSQL; see [HOSTING.md](documentation/HOSTING.md) for environment isolation, connection needs, cost assumptions, and release responsibility. No hosted resources have been provisioned by this decision. See [admin authentication](documentation/FEATURES/admin-authentication.md) for Google setup and initial provisioning, [editorial operations](documentation/FEATURES/editorial-operations.md) for server contracts and publication rules, and [admin editors](documentation/FEATURES/admin-editors.md) for the editor pages at `/admin`, [admin exam editor](documentation/FEATURES/admin-exam-editor.md) for curated exams at `/admin/exams`, and [practice](documentation/FEATURES/practice.md) for the student practice pages at `/testove`.

## Repository organization

Source code is organized by feature. Routes compose the application; feature modules own their UI and business behavior; shared infrastructure lives separately.

| Path | Purpose |
| --- | --- |
| `src/app/` | Routes, layouts, loading/error states, and server entry points |
| `src/features/` | Literature, language, questions, exams, results, and administration |
| `src/components/` | Shared UI and layout components |
| `src/lib/` | Shared configuration, helpers, and infrastructure |
| `src/server/` | Shared server-only services and infrastructure |
| `prisma/` | Database schema, migrations, and seed data |
| `public/` | Static assets |
| `tests/` | Cross-feature integration and end-to-end tests, when needed |
| `.claude/` | Product direction, design direction, and engineering instructions |
| `documentation/` | Architecture, database, and feature documentation |

This is the intended organization. Directories and documents should be added when they serve an implemented need.

## Development setup

### Windows: the official workflow

On Windows, three double-click launchers in the repository root do the whole setup and daily routine:

1. **Clone** the repository (any folder works, including names with spaces or Cyrillic).
2. **Double-click `Setup.bat`** once. It checks the computer, installs dependencies, creates the
   project-local database, writes `.env.local`, applies migrations and offers the starter content. When
   something is missing it says how to fix it, or offers to fix it itself. Setup can download a project-local
   Node.js 24 or a portable PostgreSQL 18 into `.local/`; no administrator rights are needed.
3. **Double-click `Start.bat`** whenever you work. It repairs what it can (dependencies after a pull, the
   Prisma client after a schema change, pending migrations), starts the database and the dev server, opens
   the browser when the site really answers, and shows the server log. Press **Q** or **Ctrl+C** to stop;
   closing the window stops everything too.

**`Seed.bat`** adds study content (the starter set or the demo records) and shows a before/after count per
table. All three are safe to run again at any time: they never reset the database, delete records or change
values already in `.env.local`. Logs are in `.local/logs/`. How they work, their switches and
troubleshooting: [Windows launchers](documentation/WINDOWS_LAUNCHERS.md).

Prerequisites: Windows 10 1809 or newer (Windows 11 recommended, Windows Terminal for the best look), Git,
and an internet connection for the first setup. Node.js 24 and PostgreSQL 18 are used when installed;
otherwise Setup offers to fetch them. macOS and Linux use the npm commands below.

### Runtime and package manager

| Tool | Version | Why |
| --- | --- | --- |
| Node.js | **24.x (LTS)** | Active LTS line supported until April 2028, which covers the May 2027 release target and the following year. Node.js 22 leaves support in April 2027, right before launch. |
| npm | Bundled with Node.js 24 | Ships with Node.js, so contributors install nothing extra. It is the default in the Next.js documentation and is supported by every mainstream host. |

The required Node.js major version is pinned in [`.nvmrc`](.nvmrc). With [nvm](https://github.com/nvm-sh/nvm) or [fnm](https://github.com/Schniz/fnm), run `nvm use` or `fnm use` in the repository root.

Lockfile and version-pinning conventions:

- **Use npm only.** Do not commit `yarn.lock`, `pnpm-lock.yaml`, or `bun.lockb`.
- **Commit `package-lock.json`.** Every dependency change updates it in the same commit.
- **Install from the lockfile.** Use `npm ci` for a clean install and in CI; use `npm install <package>` only when intentionally adding or changing a dependency.
- **Pin the runtime, range the libraries.** `.nvmrc` and the `engines` field in `package.json` (added when the app is initialized) pin the Node.js major version. Dependencies use npm's default caret ranges; the lockfile fixes the exact installed versions.
- **Upgrade deliberately.** Bump Node.js or major dependency versions in a dedicated change that updates this section and passes the project's checks.

### Install and run

On macOS and Linux (or on Windows without the launchers), from the repository root, using Node.js 24 and npm 11:

```sh
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The homepage links to public
learning pages; these need the local database setup below. Empty catalogs display
their publication state. Practice/exam entry pages explain that those engines are
still in development. See [public learning](documentation/FEATURES/learning-content.md)
for the format; [public learning pages](documentation/FEATURES/public-learning.md)
describe routes, data flow, publication boundaries, and required deployment metadata.

**The whole site locally, including the admin panel**, without Google credentials:

```sh
npm run db:start               # local PostgreSQL; creates .env.local
npm run db:deploy              # apply migrations
npm run db:seed:starter          # authors, works, lessons, questions and two mock exams
npm run setup:local            # adds SITE_URL and auth settings to .env.local and gives the local editor a password
npm run dev
```

Then open [http://localhost:3000/admin/sign-in](http://localhost:3000/admin/sign-in) and sign in with the email and
password in `.local/editor-sign-in.txt`. To give another administrator (an address on `ADMIN_EMAILS`) a password, run
`npm run admin:password -- <email>`; see [admin authentication](documentation/FEATURES/admin-authentication.md).

For a production build and local production server (set `SITE_URL`, which `setup:local` does, or
exams and practice refuse to start):

```sh
npm run build
npm start
```

### Environment variables

The static introductory page and unit tests require no credentials. The local
database helper creates `.env.local` only if it is absent. For another database,
copy `.env.example` to `.env.local` and replace the sample values. Next.js and
Prisma load the appropriate environment files; they must never be committed.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Server-only PostgreSQL connection URL, with a host and database name. Required when `getServerEnvironment()` is called by a server feature. On a shared or hosted database, the pooled endpoint. |
| `DIRECT_URL` | Optional direct (unpooled) URL of the same database, for migrations and backups. `npm run db:use` sets it. |
| `SHARED_DATABASE_URL` / `SHARED_DIRECT_URL` | The shared development database's pooled and direct URLs (from the project owner), read by `npm run db:use -- shared`. Only in `.env.local`. |
| `NODE_ENV` | Validated as `development`, `test`, or `production`; Next.js sets it for its commands. An omitted value defaults to `development`. |
| `TEST_DATABASE_URL` | Optional isolated test override. Only the documented local test role/database/port is accepted; ordinary `DATABASE_URL` is never a test fallback. |
| `PG_BIN_DIR` | Optional absolute directory containing a complete PostgreSQL 18 `bin` toolset. Otherwise use the project-local portable cache or PATH. |
| `SITE_URL` | Application origin for canonical URLs and assessment request checks. Use the actual HTTPS origin for deployments. Use the explicit loopback origin when testing assessment APIs in a local production build. |
| `SITE_INDEXING` | `allowed` lets search engines list the site; anything else asks them not to. Read when the site is built. |
| `CRON_SECRET` | Hosted site only: random, at least 32 letters and digits, sent by the host's scheduler to run the daily data clean-up. |
| `BETTER_AUTH_URL` | Exact application origin; HTTPS outside loopback development. Google callback is `/api/auth/callback/google`. |
| `BETTER_AUTH_SECRET` | Server-only random signing/encryption secret, at least 32 characters; different per environment. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional server-only OAuth client credentials from Google Cloud Console. Without them there is no Google sign-in (students cannot sign in; administrators use passwords). |
| `CLIENT_IP_HEADER`, `TRUSTED_PROXIES` | Where the real client IP comes from for sign-in rate limiting. Set for the host's proxy before deploying; see [admin authentication](documentation/FEATURES/admin-authentication.md#administrator-passwords). |
| `ADMIN_EMAILS` | Comma-separated emails allowed to administer content. Checked on every admin request. Only these addresses can be given a password (`npm run admin:password`). |

No `NEXT_PUBLIC_*` variables are needed. Do not put database URLs, tokens, admin
credentials, or answer keys in public environment variables. Validation errors
list variable names rather than values. See [foundation boundaries](documentation/FOUNDATION.md).

### Checks and unit tests

| Command | Behavior |
| --- | --- |
| `npm run lint` | Next.js/TypeScript ESLint rules, including type-aware unsafe-code checks; warnings fail. |
| `npm run typecheck` | Generate Next.js route types and run strict TypeScript without emitting JavaScript. |
| `npm test` | Run Vitest's Node.js unit tests once. No database or production environment files are loaded. |
| `npm run test:watch` | Re-run affected unit tests while developing. |
| `npm run build` | Compile the production application and check its server/client import boundaries. |
| `npm run check` | Run lint, type checking, unit tests, and the production build in sequence. |
| `npm run test:integration` | Apply committed migrations to the guarded local test database and run persistence/constraint/rollback tests. |
| `npm run test:e2e` | Build production assets and run Chromium desktop/mobile/tablet tests against a dedicated production server using only the guarded test database. |
| `npm run test:visual` | Visual regression screenshots of the showcase pages at 320–1280px against per-platform baselines; on request, not in CI. See `documentation/FEATURES/motion-quality.md`. |

GitHub Actions runs these checks for every pull request and every push to `main`;
see [CONTINUOUS_INTEGRATION.md](documentation/CONTINUOUS_INTEGRATION.md) for the
required check names, the isolated test database, and how secrets are protected.

Unit tests live next to their owning feature/module as `*.test.ts`; component tests are
`*.test.tsx` and run in jsdom (see [answering-controls.md](documentation/FEATURES/answering-controls.md)). Vitest uses
the same `@/*` source alias as the application. Environment tests cover invalid
configuration and safe errors; assessment tests cover score bounds and the
distinction between scored, ungraded, and self-review results. Type assertions
in those tests are also checked by `npm run typecheck`.

Next.js maintains the generated framework guidance in `AGENTS.md` when the
development server starts. Keep that file alongside the project instructions
in `CLAUDE.md` and `.claude/`; the product and engineering requirements still
apply to all application work.

### Local database and migration setup

Install the complete PostgreSQL 18 server binaries with `initdb` and `pg_ctl`
on PATH, or set `PG_BIN_DIR`. A client-tools-only installation is insufficient.
The helper uses dedicated loopback ports and does not change installed services.

```sh
npm run db:start
npm run db:deploy
npm run db:status
```

| Command | Behavior |
| --- | --- |
| `npm run db:generate` | Generate the ignored Prisma client; also runs on `npm ci` via postinstall. |
| `npm run db:migrate -- --name change_name` | Create/apply a development migration for an intentional schema change. Local database only. |
| `npm run db:deploy` | Apply existing committed migrations to the configured database. On the shared database only migrations merged into `main`. |
| `npm run db:use -- local\|shared\|status` | Switch the site between the local database and the team's shared development database (Neon), or show which is in use. See [shared development database](documentation/DATABASE.md#shared-development-database-neon). |
| `npm run db:status` | Inspect migration status. |
| `npm run db:backup` | Write a compressed `pg_dump` of the database at `DATABASE_URL` (through `DIRECT_URL`) to `.local/backups/` (or `-- --out <file>`). Contains student data: keep it encrypted. See [backup and recovery](documentation/BACKUP_RECOVERY.md). |
| `npm run db:restore:drill` | Back up the local development database, restore it into a throwaway database and check every table matches; `-- --dump <file>` checks an existing backup instead. |
| `npm run db:stop` | Stop only the project-local development cluster; retain its data. |
| `npm run db:reset` | Destructively reset only the generated project-local development database; never a shell/hosted URL. |
| `npm run db:seed:demo` | Add demo records (author, work, topics, lesson, four questions) to the local development database as drafts. Add `-- --publish` to publish them for public pages and practice. Every record is labelled `[ДЕМО]`, slugs start with `demo-`, and rerunning never duplicates or overwrites anything. Never use it for real content. Code: `prisma/demo-content.ts`. |
| `npm run db:seed:starter` | Add the starter study content (17 authors, 28 works, 23 topics, 11 lessons, 98 questions, two 41-task mock exams) to the local development database, published. Add `-- --draft` to create drafts with unreviewed questions instead. Only the local development database is reachable; rerunning never duplicates or overwrites anything. **The content is AI-drafted and must be rechecked by an editor before launch.** See [starter content](documentation/FEATURES/starter-content.md). |
| `npm run db:test:start` / `npm run db:test:stop` | Start/stop the separate local test cluster. |

To verify persistence and the browser foundation:

```sh
npm run db:test:start
npm run test:integration
npx playwright install chromium
npm run test:e2e
```

Read [DATABASE.md](documentation/DATABASE.md) for complete setup, ports,
credential handling, safe reset boundaries, author/topic constraints, fixture
cleanup, and command ownership. Database state, generated clients, and browser
reports are ignored by Git. Seeds, admin provisioning, CI, and hosted deployment
remain separate work. The only educational seed is the AI-drafted starter content above.

## Documentation map

| Topic | Where |
| --- | --- |
| Product scope and design rules | [`.claude/PROJECT_DIRECTION.md`](.claude/PROJECT_DIRECTION.md), [`.claude/DESIGN.md`](.claude/DESIGN.md) |
| Foundations, UI system, motion | [FOUNDATION](documentation/FOUNDATION.md), [UI-FOUNDATION](documentation/UI-FOUNDATION.md), [MOTION](documentation/MOTION.md) |
| Data model and migrations | [DATABASE](documentation/DATABASE.md) |
| Exams: blueprint, attempts, grading, results | [EXAM_BLUEPRINT](documentation/EXAM_BLUEPRINT.md), [assessment attempts](documentation/FEATURES/assessment-attempts.md), [grading service](documentation/FEATURES/grading-service.md), [practice](documentation/FEATURES/practice.md) |
| Content and publishing | [learning content](documentation/FEATURES/learning-content.md), [learning publishing](documentation/FEATURES/learning-publishing.md), [reading passages](documentation/FEATURES/reading-passages.md), [images](documentation/FEATURES/content-images.md), [content import](documentation/FEATURES/content-import.md), [editorial operations](documentation/FEATURES/editorial-operations.md), [starter content](documentation/FEATURES/starter-content.md) |
| Admin access and student accounts | [admin authentication](documentation/FEATURES/admin-authentication.md), [student privacy](documentation/FEATURES/student-privacy.md) |
| Security, accessibility, performance | [SECURITY](documentation/SECURITY.md), [ACCESSIBILITY](documentation/ACCESSIBILITY.md), [PERFORMANCE](documentation/PERFORMANCE.md) |
| Windows launchers (Setup.bat, Start.bat, Seed.bat) | [WINDOWS_LAUNCHERS](documentation/WINDOWS_LAUNCHERS.md) |
| Setting up a development machine | [DEVELOPMENT_SETUP](documentation/DEVELOPMENT_SETUP.md) |
| CI, hosting, backups | [CONTINUOUS_INTEGRATION](documentation/CONTINUOUS_INTEGRATION.md), [HOSTING](documentation/HOSTING.md), [BACKUP_RECOVERY](documentation/BACKUP_RECOVERY.md) |
| Licences and attribution | [ATTRIBUTION](documentation/ATTRIBUTION.md), [`LICENSE`](LICENSE) |

Every feature document in [`documentation/FEATURES/`](documentation/FEATURES/) names the files it describes.

## Working on the project

Read these documents before making changes:

- [.claude/PROJECT_DIRECTION.md](.claude/PROJECT_DIRECTION.md) — product requirements, MVP boundaries, and milestones.
- [.claude/CLAUDE.md](.claude/CLAUDE.md) — coding, architecture, testing, documentation, and issue workflow rules.
- `.claude/DESIGN.md` — visual and UX direction, when available.
- `documentation/` — relevant system and feature explanations, as they are added.

Code and technical documentation use English. Student-facing text and educational content use Bulgarian.

Prioritize code a human can follow from page or interaction through validation, authorization, business logic, database access, and back to the UI. Use explicit names, focused modules, and straightforward control flow. Document non-obvious connections and decisions alongside meaningful changes.

Work from issues with observable acceptance criteria. Inspect existing patterns, implement within scope, run the available checks appropriate to the change, update affected documentation, and report what was actually verified. Grading correctness, admin authorization, answer visibility, result privacy, and exam recovery deserve particular attention.

## MVP boundaries

The first release focuses on БЕЛ preparation. Payments, AI tutoring or essay scoring, other subjects, leaderboards, and personalized progress systems are outside the MVP. Learning, practice, and exams never require an account; an optional student sign-in that keeps results across devices is planned after the anonymous loop works (see `.claude/PROJECT_DIRECTION.md` section 4.8).

Educational content must be reviewed before publication. Exam composition and scoring must be checked against the official specification for the targeted year. Official past papers, adapted material, and original practice content must be clearly distinguished, with sources and usage rights reviewed before republication.
