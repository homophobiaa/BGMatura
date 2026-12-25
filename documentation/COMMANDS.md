# Setup and commands in detail

Everything a developer runs, and what it does. For the short version, see the [README](../README.md); on Windows,
the [launchers](WINDOWS_LAUNCHERS.md) do the setup and the daily routine for you.

## Runtime and package manager

| Tool | Version | Why |
| --- | --- | --- |
| Node.js | **24.x (LTS)** | Active LTS line supported until April 2028, which covers the May 2027 release target and the following year. Node.js 22 leaves support in April 2027, right before launch. |
| npm | Bundled with Node.js 24 | Ships with Node.js, so contributors install nothing extra. It is the default in the Next.js documentation and is supported by every mainstream host. |

The required Node.js major version is pinned in [`.nvmrc`](../.nvmrc). With [nvm](https://github.com/nvm-sh/nvm) or [fnm](https://github.com/Schniz/fnm), run `nvm use` or `fnm use` in the repository root.

Lockfile and version-pinning conventions:

- **Use npm only.** Do not commit `yarn.lock`, `pnpm-lock.yaml`, or `bun.lockb`.
- **Commit `package-lock.json`.** Every dependency change updates it in the same commit.
- **Install from the lockfile.** Use `npm ci` for a clean install and in CI; use `npm install <package>` only when intentionally adding or changing a dependency.
- **Pin the runtime, range the libraries.** `.nvmrc` and the `engines` field in `package.json` (added when the app is initialized) pin the Node.js major version. Dependencies use npm's default caret ranges; the lockfile fixes the exact installed versions.
- **Upgrade deliberately.** Bump Node.js or major dependency versions in a dedicated change that updates this section and passes the project's checks.

## Install and run

On macOS and Linux (or on Windows without the launchers), from the repository root, using Node.js 24 and npm 11:

```sh
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The pages need the local database below. See
[public learning](FEATURES/public-learning.md) for routes, data flow and publication boundaries.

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
`npm run admin:password -- <email>`; see [admin authentication](FEATURES/admin-authentication.md).

For a production build and local production server (set `SITE_URL`, which `setup:local` does, or
exams and practice refuse to start):

```sh
npm run build
npm start
```

## Environment variables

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
| `CLIENT_IP_HEADER`, `TRUSTED_PROXIES` | Where the real client IP comes from for sign-in rate limiting. Set for the host's proxy before deploying; see [admin authentication](FEATURES/admin-authentication.md#administrator-passwords). |
| `ADMIN_EMAILS` | Comma-separated emails allowed to administer content. Checked on every admin request. Only these addresses can be given a password (`npm run admin:password`). |

No `NEXT_PUBLIC_*` variables are needed. Do not put database URLs, tokens, admin
credentials, or answer keys in public environment variables. Validation errors
list variable names rather than values. See [foundation boundaries](FOUNDATION.md).

## Checks and unit tests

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
| `npm run test:visual` | Compare whole pages with pictures of them taken earlier on the same computer; on request, not in CI. See [motion quality](FEATURES/motion-quality.md). |
| `npm run readme:media` | Record the moving pictures of the README from a local site into `documentation/media/`. |

GitHub Actions runs these checks for every pull request and every push to `main`;
see [CONTINUOUS_INTEGRATION.md](CONTINUOUS_INTEGRATION.md) for the
required check names, the isolated test database, and how secrets are protected.

Unit tests live next to their owning feature/module as `*.test.ts`; component tests are
`*.test.tsx` and run in jsdom (see [answering-controls.md](FEATURES/answering-controls.md)). Vitest uses
the same `@/*` source alias as the application. Environment tests cover invalid
configuration and safe errors; assessment tests cover score bounds and the
distinction between scored, ungraded, and self-review results. Type assertions
in those tests are also checked by `npm run typecheck`.

Next.js maintains the generated framework guidance in `AGENTS.md` when the
development server starts. Keep that file alongside the project instructions
in `CLAUDE.md` and `.claude/`; the product and engineering requirements still
apply to all application work.

## Local database and migration setup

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
| `npm run db:use -- local\|shared\|status` | Switch the site between the local database and the team's shared development database (Neon), or show which is in use. See [shared development database](DATABASE.md#shared-development-database-neon). |
| `npm run db:status` | Inspect migration status. |
| `npm run db:backup` | Write a compressed `pg_dump` of the database at `DATABASE_URL` (through `DIRECT_URL`) to `.local/backups/` (or `-- --out <file>`). Contains student data: keep it encrypted. See [backup and recovery](BACKUP_RECOVERY.md). |
| `npm run db:restore:drill` | Back up the local development database, restore it into a throwaway database and check every table matches; `-- --dump <file>` checks an existing backup instead. |
| `npm run db:stop` | Stop only the project-local development cluster; retain its data. |
| `npm run db:reset` | Destructively reset only the generated project-local development database; never a shell/hosted URL. |
| `npm run db:seed:demo` | Add demo records (author, work, topics, lesson, four questions) to the local development database as drafts. Add `-- --publish` to publish them for public pages and practice. Every record is labelled `[ДЕМО]`, slugs start with `demo-`, and rerunning never duplicates or overwrites anything. Never use it for real content. Code: `prisma/demo-content.ts`. |
| `npm run db:seed:starter` | Add the starter study content (17 authors, 28 works, 23 topics, 11 lessons, 98 questions, two 41-task mock exams) to the local development database, published. Add `-- --draft` to create drafts with unreviewed questions instead. Only the local development database is reachable; rerunning never duplicates or overwrites anything. **The content is AI-drafted and must be rechecked by an editor before launch.** See [starter content](FEATURES/starter-content.md). |
| `npm run db:test:start` / `npm run db:test:stop` | Start/stop the separate local test cluster. |

To verify persistence and the browser foundation:

```sh
npm run db:test:start
npm run test:integration
npx playwright install chromium
npm run test:e2e
```

Read [DATABASE.md](DATABASE.md) for complete setup, ports,
credential handling, safe reset boundaries, author/topic constraints, fixture
cleanup, and command ownership. Database state, generated clients, and browser
reports are ignored by Git. The only educational seed is the AI-drafted starter content above.
