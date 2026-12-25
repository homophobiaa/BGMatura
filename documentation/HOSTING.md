# Managed hosting decision

Decision for #5: use **Vercel** for the Next.js application and **Neon PostgreSQL** for the database.
**The site is deployed, and still closed to the public** (#148). See [What is online now](#what-is-online-now).

Vercel fits the existing App Router/Node.js deployment without a second backend.
Neon provides managed PostgreSQL and isolated database branches. Keep the current
Prisma 7/`@prisma/adapter-pg` stack and ordinary PostgreSQL connections; selecting
Neon does not introduce its auth, storage, or other backend products. A single
managed VM would add server operations; a larger backend platform is unnecessary
for this app's existing data/auth boundaries.

## Connections and placement

- Run the app in a Node.js 24 runtime, with the agreed npm lockfile workflow.
  Confirm provider support and matching PostgreSQL 18 before provisioning.
- App and database run in Frankfurt: Vercel `fra1` (`vercel.json`) and Neon AWS
  `eu-central-1`.
- App functions use a **pooled**, TLS-required Neon URL as server-only
  `DATABASE_URL`. Keep the existing small Prisma/pg connection pool; monitor
  total concurrent connections across function instances before raising it.
- Migrations use the **direct** TLS-required URL. `npm run db:deploy` takes it from
  `DIRECT_URL`, on the release operator's computer only.
  Neon's [Prisma connection guidance](https://neon.com/docs/guides/prisma)
  distinguishes pooled app connections and direct CLI connections.
- Build with `npm ci` and `npm run build`. Never add schema migrations or demo
  seeds to the ordinary Vercel build command. A successful static build does not
  demonstrate database connectivity or a complete production release.

## Environments

| Environment | App | Database and permitted data |
| --- | --- | --- |
| Local development | Existing `npm run dev` | Existing loopback PostgreSQL dev cluster; synthetic/editor-created drafts only |
| Automated tests | GitHub Actions/local test runner | Throwaway guarded test database; no production credentials |
| PR preview | Vercel preview deployment | None for now. If one is ever needed: a disposable Neon branch from a **sanitized non-production baseline**, with its own role and URL |
| Production | Vercel production deployment | Separate Neon production project and credentials; reviewed educational content and live attempts |

Do not branch production student data into public previews. Fork PRs and
untrusted branches receive no hosting/database secrets. A preview may remain
static or disabled until a maintainer creates its isolated database. Protect
preview access/indexing before exposing editor screens or non-public content.
Never point tests, previews, seeds, or local helpers at the production URL.

## What is online now

Set up on 2026-12-25, on both providers' free plans.

| Part | Where |
| --- | --- |
| Application | Vercel project `bgmatura`, address `https://bgmatura.vercel.app`, Node.js 24, region `fra1` |
| Database | Neon project "BGMatura production", PostgreSQL 18, `eu-central-1`; separate from the development project |
| Who can open it | Only people signed in to the Vercel account: Vercel Authentication covers all deployments |
| Search engines | Kept away (`SITE_INDEXING` is not set) |
| Releases | The GitHub repository is connected; `main` is the production branch |

Checked on the live address, signed in to Vercel: the main pages and all 27 works open, a missing page answers 404, the
database answers, practice starts and grades an answer, an administrator signs in with Google and reaches `/admin`, and
a visitor without the Vercel account gets only Vercel's sign-in page.

Not checked there yet: `npm run deploy:check` (Vercel's protection stops it, see step 6), a student account being
refused at `/admin` (checked locally), a mock exam (none exists yet), and the first nightly clean-up.

**To open the site to everyone:** turn the protection off, run the check, then publish the Google sign-in app as
described in [admin-authentication.md](FEATURES/admin-authentication.md#google-sign-in-status). Google needs a home page
and a privacy page that anyone can open.

## Going online

This is how the site above was set up, and how to do it again. The steps were rehearsed on 2026-12-25 against a new, empty local database: migrations, administrator password,
production build, `deploy:check`, administrator sign-in and the clean-up all worked. Step 5 is not needed when administrators sign in with Google.

One person, the **release operator** (the project owner unless they name someone), does this. Until step 6 the site is
visible only to people signed in to the Vercel account or given a share link.

1. **Database.** In Neon, create a new project for production, PostgreSQL 18, region AWS `eu-central-1` (Frankfurt),
   the region of the development project. Do not use the development project or a branch of it. Copy the pooled and
   the direct address, both with `sslmode=verify-full`.
2. **Tables.** On your own computer, on an up-to-date `main`, set the two addresses for one terminal and run the
   migrations. They are applied from here, never by Vercel's build, so that two builds cannot race.

   ```powershell
   $env:DATABASE_URL = "<pooled address>"; $env:DIRECT_URL = "<direct address>"
   npm run db:deploy
   ```

   The command prints the database it is about to change. Close the terminal afterwards.
3. **Application.** In Vercel, import the GitHub repository. `vercel.json` already sets the framework, the build, the
   region (`fra1`, Frankfurt, next to the database) and the daily clean-up. Set the variables below for **Production**
   only, then deploy.
4. **Keep it closed.** In the project's Deployment Protection settings choose Vercel Authentication for **all
   deployments**, including the production address. It is included in every plan.
5. **Administrator.** In a terminal set up as in step 2, with `ADMIN_EMAILS` also set to the same list as in Vercel,
   run `npm run admin:password -- <email>` and store the password it prints once.
6. **Check it.** Protection stops the check at Vercel's own sign-in, so turn it off for the production address, then:

   ```powershell
   npm run deploy:check -- https://<address>
   ```

   All checks must pass. Also sign in at `/admin/sign-in`, and confirm that a student account sees the refusal at
   `/admin`. If anything is wrong, turn protection on again while it is fixed. Search engines are still kept away.
7. **Content.** See [What goes into the production database](#what-goes-into-the-production-database).
8. **Launch.** When #150 is done, set `SITE_INDEXING=allowed`, redeploy, and run the check with `--expect-indexing`.

| Variable (Production) | Value |
| --- | --- |
| `DATABASE_URL` | The pooled address |
| `SITE_URL`, `BETTER_AUTH_URL` | The exact public address, such as `https://example.com`. Both must match it, or practice and sign-in refuse to work. |
| `BETTER_AUTH_SECRET`, `CRON_SECRET` | Two different new random values. Make each with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. |
| `ADMIN_EMAILS` | The administrators' addresses, separated by commas |
| `CLIENT_IP_HEADER` | `x-forwarded-for`. Vercel overwrites it with the visitor's address. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional, for student sign-in (#203) |
| `SITE_INDEXING` | Leave out until launch |

Do not give Vercel `DIRECT_URL`; the application never uses it. Mark the secrets as sensitive. Give pull request
previews no database: without `DATABASE_URL` their static pages open and nothing else can be reached.

### What goes into the production database

- Never `db:seed:demo` or `db:seed:starter`. They cannot reach it: both only ever write to the local database.
- Content is written once, in the shared development database, and then copied. The first copy, on 2026-12-25, moved the
  content tables as they were, drafts included, in one transaction, and compared every table afterwards. No accounts,
  sessions or attempts were copied. That way only fits an empty database: once students have attempts or an
  administrator has edited content in production, later changes need a way that keeps both.
- For a first look by the teacher and a class, the site can go online with whatever is reviewed by then. An empty
  catalogue says so honestly.

### Every later release

1. Merge to `main` with green CI. Vercel builds and publishes `main` by itself.
2. If the change contains a migration, apply it **before** merging the code that needs it: `npm run db:backup`, then
   `npm run db:deploy`, both pointed at production as in step 2. The command refuses migrations that are not on `main`,
   so such a change is merged in two pull requests, the migration first. Migrations only add things the running
   version can ignore ([BACKUP_RECOVERY.md](BACKUP_RECOVERY.md#migrations-and-rollback)).
3. Run `npm run deploy:check -- https://<address>`.

### When something goes wrong

| What you see | What to do |
| --- | --- |
| The new version is broken | In Vercel, promote the previous deployment (Instant Rollback). This does not undo a migration, and does not need to while migrations only add. |
| A migration fails | Nothing is published yet. Keep the running version, and write a corrected migration. Do not edit the failed one. |
| `/api/health` answers 503 | The site is up but cannot reach the database. Check Neon's status and whether the free allowance is used up, then `DATABASE_URL`. |
| Data was damaged or deleted | [BACKUP_RECOVERY.md](BACKUP_RECOVERY.md#restoring) |
| A secret leaked | Replace it where it was issued, update Vercel, redeploy. A new `BETTER_AUTH_SECRET` signs everyone out. |

### Watching it without following students

- **Is it up?** Point any uptime monitor at `/api/health`. It answers `200` when the database answers, `503` when not,
  and nothing more. Check every 5 minutes at most on Neon's free plan: each check wakes the database, and its monthly
  compute allowance is limited.
- **Errors:** Vercel's runtime logs, kept for one hour on Hobby and one day on Pro. The application logs what failed,
  never answers, names, addresses or tokens.
- **The clean-up:** each run logs how many records it removed. Vercel does not retry a failed run; the next day's run
  does the same work.
- No analytics or tracking script is installed. Adding one is a privacy decision for the owner
  ([student-privacy.md](FEATURES/student-privacy.md)).

## Costs and decisions for the owner

Prices in USD, read on 2026-12-25 from [Vercel](https://vercel.com/pricing) and [Neon](https://neon.com/pricing).
Check them again when signing up.

| | Free | Paid |
| --- | --- | --- |
| Vercel | Hobby, $0: personal, non-commercial use, one developer, logs for 1 hour | Pro, $20 a month for each developer, logs for 1 day |
| Neon | Free, $0: 1 GB and 100 compute hours a month for each project. The database is suspended when they run out. Restore window 6 hours. | Launch: $0.106 per compute hour and $0.35 per GB a month, no minimum. Restore window up to 7 days. |

- **For a class trial** both free plans are enough, if the site is eligible for Hobby: free for students, no payments
  or advertising. The owner confirms that with Vercel's [terms](https://vercel.com/docs/plans/hobby).
- **Before a public launch** move Neon to Launch: six hours is too short a time to notice lost data. At 100 compute hours
  and 1 GB that is about $11 a month. With Vercel Pro as well, about $31.

The owner decides:

1. Which accounts own the Vercel and Neon projects.
2. Free plans for the trial, and a monthly budget for the launch.
3. The address: a free `*.vercel.app` one, or a domain, which costs extra each year.
4. When the first deployment happens, and who may see it.

## Deployment and migration responsibility

The repository maintainers designate one **release operator** who owns access
to the hosting accounts and production secrets. That role is responsible for:

1. Recording account ownership, region, plan/budget, recovery requirements, and
   environment-specific secrets before provisioning or granting team access.
2. Checking CI and reviewing migrations; testing them on an isolated preview
   first. Run only committed migrations with `npm run db:deploy`.
3. Following [Going online](#going-online) and [Every later release](#every-later-release).
4. Removing expired preview branches and credentials and reviewing usage.
