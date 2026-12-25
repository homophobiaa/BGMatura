# Continuous integration

Two workflows give every pull request automated build and correctness feedback. Both run
for each pull request and each push to `main`, and a newer push to the same pull request
cancels that workflow's run that is still in progress.

- [`.github/workflows/ci.yml`](../.github/workflows/ci.yml): the fast checks.
- [`.github/workflows/database-tests.yml`](../.github/workflows/database-tests.yml): the
  database and browser tests. It is **skipped when a change touches only Markdown,
  `documentation/` or `LICENSE`**, since those cannot affect it. Any other file runs it.

## When checks are skipped

Two kinds of runs could not tell us anything new, so they finish early
([`.github/actions/needed`](../.github/actions/needed/action.yml) decides):

- **Only documentation changed** (Markdown, `documentation/`, `LICENSE`). `database-tests.yml` does not start, and
  `Lint, types, unit tests, build` reports success after a few seconds without running its commands.
- **`main` received files that already passed.** When a pull request passes, a workflow stores a small artifact named
  after the Git tree it tested (`passed-ci-<tree>`, `passed-database-tests-<tree>`, kept 30 days). The tree identifies
  the exact contents of every file, and a pull request is tested merged into `main`. So if `main` has not moved, the
  merge has the same tree and is not tested again. If it has moved, the tree differs and every check runs.

Records from forks are ignored, since a fork could change the workflow that writes them. If anything about the
decision fails, the checks run. On `main` the packages and Chromium are installed even when the checks are skipped,
because pull requests can only reuse what a run on `main` has stored.

## Browser test jobs

The browser tests run as five parallel jobs, each with its own database and production server: the desktop tests in
two halves (`--shard`), the phone size, the tablet size, and the frame-time budgets. The repository is public, so
GitHub-hosted runner minutes are free.

- **Which sizes a test needs.** A spec runs at all three sizes unless `sizeIndependentSpecs` in
  [`playwright.config.ts`](../playwright.config.ts) names it. That list is only for rules the server decides: access,
  security headers, indexing, attempt cookies. Anything a student or editor sees stays at all three.
- **Frame-time budgets** (`motion.spec.ts`, "performance budgets") are the Playwright project `performance`. In CI they
  have a machine to themselves; locally, `npm run test:e2e -- --project performance` runs them after the desktop tests.
  Either way nothing else uses the CPU while frames are measured. In CI a failed budget is retried up to twice, since
  shared runners are noisy; a real regression fails every attempt.
- **Each job builds the site itself**, which takes about 27 seconds. Building once in a job of its own and sharing the
  result was considered and is slower: the browser jobs would wait about 70 seconds for that job to start, install, build
  and upload.

## Jobs and required checks

No check is currently required by the repository's rules; merges wait for green CI by
practice. If checks are made required later, require only `Lint, types, unit tests, build`
as a status check. It always reports, also when it skips its commands; a check from `database-tests.yml` would never
report on a documentation-only pull request and would block it.

| Check name | Workflow | What it runs |
| --- | --- | --- |
| `Lint, types, unit tests, build` | `ci.yml` | `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` |
| `Database integration tests` | `database-tests.yml` | `npm run test:integration` |
| `Browser tests (desktop-1)`, `(desktop-2)`, `(mobile)`, `(tablet)`, `(performance)` | `database-tests.yml` | `npm run test:e2e -- --project <name>`, with `--shard` for the two desktop halves and `--no-deps` for the frame-time budgets |

Every job installs through one shared step ([below](#installed-dependencies)). Run the
same commands locally with `npm run check`, `npm run test:integration`, and
`npm run test:e2e`.

## Installed dependencies

[`.github/actions/install`](../.github/actions/install/action.yml) sets up Node.js 24 and the packages for every job.
It keeps two GitHub caches, because unpacking the packages was the slowest avoidable part of each job:

| Cache | Holds | A new one is made when |
| --- | --- | --- |
| `packages-…` | `node_modules` | `package.json`, `package-lock.json`, the Node.js version or the operating system changes |
| `chromium-…` | Playwright's Chromium (browser jobs only) | The installed Playwright version changes |

Without a matching cache the job runs `npm ci`, which uses exactly the versions in `package-lock.json` and fails when
the lockfile and `package.json` disagree. With one, it only generates the Prisma client, because the schema can change
while the packages do not. A pull request can read the caches of `main` and its own, never those of another pull request.

If a cache is ever suspected of being wrong, delete it (`gh cache list`, `gh cache delete <key>`) and rerun: the next
job installs from the lockfile again.

## Database tests and secrets

Each database job starts a throwaway PostgreSQL 18 service container that exists only
for that job. It listens on the one target the test runner accepts: user and database
`bgmatura_test` on loopback port `55433`. The container uses trust authentication on
the runner, so **no password, token, or repository secret is used or stored**.
`TEST_DATABASE_URL` points at that container, and the runner's guard still refuses any
other target before a migration or query runs. Production and development database URLs
are never configured in CI.

Other protections in the workflow:

- The token is read-only (`permissions: contents: read`) and checkout does not persist
  its credentials.
- The workflow uses `pull_request`, never `pull_request_target`, so code from a fork
  runs without access to secrets, and none are needed.
- Actions are pinned to commit SHAs, with the release version in a comment. Update a pin
  deliberately and review the release when you do.
- If a browser test fails, its traces are kept for seven days as the `playwright-traces`
  artifact, named after the job (`playwright-traces-desktop-1` and so on). Review a trace before sharing it outside the team, since it can contain page
  content.

## When a check fails

Reproduce locally with the matching command from the table above. Integration and
browser tests need the local test database described in
[DATABASE.md](DATABASE.md). A failing `npm ci` usually means `package-lock.json` was not
updated with `package.json`.

## Changing the workflow

Keep the commands here aligned with the `package.json` scripts, keep the matrix in
`database-tests.yml` in step with the projects in `playwright.config.ts`, and avoid
adding secrets. Anything that needs a secret, such as a deployment, belongs in a
separate workflow with its own review.
