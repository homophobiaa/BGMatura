<div align="center">

<img src="documentation/media/banner.webp" width="100%" alt="BG Matura: a Bulgarian village at sunrise, with smoke from the chimneys, birds, drifting clouds and falling petals">

### Learn the works, practise, take a mock exam. Free, and without an account.

BG Matura prepares 12th-graders for the Bulgarian language and literature matriculation exam, **ДЗИ по БЕЛ**.

[![CI](https://github.com/homophobiaa/BGMatura/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/homophobiaa/BGMatura/actions/workflows/ci.yml)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-123b3b)](https://nextjs.org)
[![TypeScript, strict](https://img.shields.io/badge/TypeScript-strict-123b3b)](tsconfig.json)
[![PostgreSQL 18](https://img.shields.io/badge/PostgreSQL-18-123b3b)](documentation/DATABASE.md)
[![GPL-3.0](https://img.shields.io/badge/licence-GPL--3.0-b3304c)](LICENSE)

[A look inside](#every-work-has-its-own-world) · [Run it](#run-it) · [How it is built](#how-it-is-built) · [Documentation](#documentation)

</div>

## Every work has its own world

<img src="documentation/media/works.webp" width="100%" alt="Eight moving pictures: a flag over the cherry-wood cannon, wood nymphs around the wounded Hadzhi Dimitar, a cart by the mill, an iron lamp over a hearth, an ark at night, Bay Ganyo waving from a train, a rose on a village square, and swallows on a telegraph wire">

Each picture shows something that is in the text: the cherry-wood cannon of „Под игото“, the lamp over the hearth in
„Железният светилник“, the swallows of „По жицата“. They are drawn in code, and one wind moves the grass, the smoke and the
flags. Visitors can pause them, and they stay still for anyone who prefers less motion.

### Step into a work

Choose a picture and it opens into the landscape of the page, with a summary, characters, themes, ideas for
interpretation, and questions about that work.

<img src="documentation/media/open-a-work.webp" width="100%" alt="A work is chosen in the catalog, and its picture opens into the landscape of its page">

### Practise like in a notebook

Circle an answer, have it checked, and read why it is right.

<img src="documentation/media/practice.webp" width="100%" alt="A question on squared notebook paper is answered, highlighted in green, and explained">

### Made for the phone in your hand

<img src="documentation/media/phone.webp" width="100%" alt="Four phone screens: the home page, a work, the choice of a practice topic, and the mock exams">

## What it does

| Part | What it gives |
| --- | --- |
| **Learn** | Works, authors and a timeline, language lessons, and a search that opens from any page |
| **Practise** | Questions by topic or by work, with an explanation after every answer |
| **Mock exam** | A timed exam that saves itself, survives a refresh, and ends with a result by topic |
| **Review** | What went wrong, why, and the lesson to read next |
| **Keep results** | An optional sign-in; studying never needs an account |
| **For editors** | Works, lessons, questions and exams with previews, sources and publication rules |

Essays are never given an invented score. The student gets guidance and reviews them against criteria.

**Where the project stands:** everything above works locally and is in development. The site is not online yet. Next are
real sign-in keys ([#203](https://github.com/homophobiaa/BGMatura/issues/203)), hosting
([#148](https://github.com/homophobiaa/BGMatura/issues/148)) and the launch checks
([#150](https://github.com/homophobiaa/BGMatura/issues/150)), ahead of the May 2027 exams. BG Matura is an independent
student project, not an official platform of the Ministry of Education.

## Run it

**Windows:** clone the repository, then double-click

1. **`Setup.bat`** once. It installs what is missing, creates a local database and offers starter content. No
   administrator rights are needed.
2. **`Start.bat`** whenever you work. It starts the site and opens the browser. Press **Q** to stop.

`Seed.bat` adds study content later. All three are safe to run again; [how they work](documentation/WINDOWS_LAUNCHERS.md).

<details>
<summary><b>macOS, Linux, or by hand</b></summary>

You need Node.js 24, npm 11 and the PostgreSQL 18 server tools (on PATH, or in `PG_BIN_DIR`).

```sh
npm ci
npm run db:start          # local PostgreSQL; creates .env.local
npm run db:deploy         # apply migrations
npm run db:seed:starter   # starter works, lessons, questions and two mock exams
npm run setup:local       # local settings, and a password for the local editor
npm run dev
```

Open [localhost:3000](http://localhost:3000). The editor's sign-in for `/admin` is in `.local/editor-sign-in.txt`.

</details>

<details>
<summary><b>Checks and tests</b></summary>

| Command | What it checks |
| --- | --- |
| `npm run check` | Lint, types, unit tests and the production build |
| `npm run test:integration` | The database: constraints, transactions, access |
| `npm run test:e2e` | The whole site in a browser: desktop, phone and tablet, with accessibility and motion |

The last two need `npm run db:test:start`. GitHub Actions runs them all on every pull request.

</details>

<details>
<summary><b>Environment variables</b></summary>

`Setup.bat` and `npm run setup:local` write the local values to `.env.local`, which is never committed.

- **Database:** `DATABASE_URL`, `DIRECT_URL`, `SHARED_DATABASE_URL`, `SHARED_DIRECT_URL`, `TEST_DATABASE_URL`, `PG_BIN_DIR`
- **Site:** `SITE_URL`, `SITE_INDEXING`, `CRON_SECRET`, `NODE_ENV`
- **Sign-in:** `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ADMIN_EMAILS`,
  `CLIENT_IP_HEADER`, `TRUSTED_PROXIES`

[What each one does](documentation/COMMANDS.md#environment-variables)

</details>

## How it is built

One Next.js application with React and strict TypeScript, PostgreSQL through Prisma, Tailwind CSS, and Zod at every
boundary. Answers are graded on the server, and the keys never reach the browser before they should.

```mermaid
flowchart LR
  student([Student]) --> pages[Pages<br/>src/app]
  editor([Editor]) --> admin[Admin<br/>/admin]
  pages --> features[Features<br/>src/features]
  admin --> features
  features --> grading[Grading service]
  features --> data[(PostgreSQL)]
  grading --> data
```

| Folder | What is in it |
| --- | --- |
| `src/app/` | Routes, layouts and server entry points |
| `src/features/` | One folder per feature: its interface, rules and tests |
| `src/features/scenes/` | The drawings and the wind that moves them |
| `src/components/`, `src/lib/`, `src/server/` | What features share |
| `prisma/` | Schema, migrations and starter content |
| `tests/` | Database and browser tests |
| `documentation/` | How each part works, and why |

## Documentation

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
| Every command and environment variable | [COMMANDS](documentation/COMMANDS.md) |
| Setting up a development machine | [DEVELOPMENT_SETUP](documentation/DEVELOPMENT_SETUP.md) |
| CI, hosting, backups | [CONTINUOUS_INTEGRATION](documentation/CONTINUOUS_INTEGRATION.md), [HOSTING](documentation/HOSTING.md), [BACKUP_RECOVERY](documentation/BACKUP_RECOVERY.md) |
| Licences and attribution | [ATTRIBUTION](documentation/ATTRIBUTION.md), [`LICENSE`](LICENSE) |

Every feature document in [`documentation/FEATURES/`](documentation/FEATURES/) names the files it describes.

## Working on the project

Read [the engineering rules](.claude/CLAUDE.md) and [the product direction](.claude/PROJECT_DIRECTION.md) first. Work from
an issue, one pull request each, and merge only when every check is green. Code and documentation are in English;
everything a student reads is in Bulgarian. Teacher-supplied material and answer keys never go into this public repository.

## Licence

[GPL-3.0](LICENSE). The drawings are original; fonts and packages are listed in [ATTRIBUTION](documentation/ATTRIBUTION.md).
