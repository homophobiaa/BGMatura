# Development environment setup

How to get a working copy of BG Matura on a new machine, whether you are joining the project or moving to another
computer. Code, documentation and open work (GitHub issues) are in the repository; secrets and local data are not.

## What you need

- Git, and access to this repository for pushing branches.
- Node.js 24 and the PostgreSQL 18 server tools. On Windows, Setup.bat finds them or offers to download them.
- For the shared development database, its two connection URLs (see [Private values](#private-values)). They are
  optional: without them the site runs on a local database.

## Set up on Windows

1. Clone the repository:

   ```sh
   git clone https://github.com/homophobiaa/BGMatura.git
   ```

2. Double-click `Setup.bat`. It installs dependencies, creates the local database and writes `.env.local`. See
   [Windows launchers](WINDOWS_LAUNCHERS.md).
3. When it asks which database the site should use, choose local, or choose shared and paste the two URLs. To
   change this later, use `npm run db:use` ([shared development database](DATABASE.md#shared-development-database-neon)).
4. Set your Git name and email if this machine has none (`git config user.name`, `git config user.email`).
5. Double-click `Start.bat`.

On macOS or Linux, follow the manual steps in the [README](../README.md).

## Private values

Share these through a password manager. Never put them in the repository (it is public), an issue or a pull request.

| Value | Where it lives | Where to get it |
| --- | --- | --- |
| Shared database URLs | `SHARED_DATABASE_URL` and `SHARED_DIRECT_URL` in `.env.local` | The project owner, or the Neon console (branch `development`, Connect, pooled and direct) |
| Administrator password on the shared database | Your password manager | `npm run admin:password -- <email>` sets a new one and ends that account's earlier sessions |
| Google sign-in credentials (optional) | `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env.local` | The project owner |
| Confidential source material | Outside the repository | The project owner |

Do not copy a whole `.env.local` between machines: its local database password belongs to one machine's cluster.
Setup.bat generates the other local values.

## Moving between machines

- Before you switch, commit and push. Uncommitted changes, stashes and unpushed branches stay behind.
- After you switch, run `git pull`, then `Start.bat`. It reinstalls dependencies when the lockfile changed and applies
  merged migrations.
- Local database content stays on its machine. Content that others need belongs in the shared database.
- AI assistant conversations and memory also stay on one machine. The rules assistants follow are in
  [`.claude/CLAUDE.md`](../.claude/CLAUDE.md); record decisions in issues or documentation.
