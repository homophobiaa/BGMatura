# Security overview

What protects BG Matura, where it lives, and what was verified in the #145 audit (2026-12-15). Detailed rules stay in the
feature documents linked below; this page is the map.

## Protections in place

| Area | Protection | Where |
| --- | --- | --- |
| Admin access | Every admin page and API authorizes on the server from the `ADMIN_EMAILS` allowlist, on each request; same-origin checks on writes | `src/features/admin/server/authorization.ts`, [admin-authentication.md](FEATURES/admin-authentication.md) |
| Administrator passwords | Allowlisted admins only, created by an operator command; no sign-up or email reset; scrypt hashes; identical failures; 5 attempts per 5 minutes per client IP, shared across instances | `src/features/admin/password-accounts.ts`, `src/features/admin/server/auth.ts`, [admin-authentication.md](FEATURES/admin-authentication.md#administrator-passwords) |
| Attempts and results | Unguessable token in an HttpOnly, path-scoped cookie (Secure on HTTPS); only its SHA-256 digest is stored; origin checks on writes | `src/features/attempts/server/` |
| Answer keys | Never in an active attempt's response; graded on the server; snapshots preserve completed attempts | `tests/integration/assessment-attempts.test.ts` asserts the private fixtures stay out |
| Input | Zod validation on every server entry point | feature `server/` modules |
| Rendering | Structured content blocks, no raw HTML | [learning-content.md](FEATURES/learning-content.md) |
| Uploaded images | Editors only, size limit while reading, type from the bytes, re-encoded without metadata; served with `nosniff` and a sandboxing policy | [content-images.md](FEATURES/content-images.md) |
| Student data | Name and verified email only; deletion; retention of sessions, inactive accounts and expired anonymous attempts | [student-privacy.md](FEATURES/student-privacy.md) |
| Scheduled clean-up | `GET /api/maintenance/retention` answers only a request carrying `CRON_SECRET` (32 characters or more); without the secret set it is closed | `src/features/maintenance/server/cron-access.ts` |
| Response headers | `X-Frame-Options: DENY`, `nosniff`, `strict-origin-when-cross-origin` referrer, restrictive `Permissions-Policy`, HSTS (effective on HTTPS), no `X-Powered-By`; admin is also `no-store` and `noindex` | `next.config.ts`, `tests/browser/security-headers.spec.ts` |

## Verified in the audit

- **Client bundles** (production build): no `BETTER_AUTH_SECRET`, Google client secret, database password or Prisma
  client. Answer-key *field names* appear only in practice/exam/admin client code; the values are sent only after an
  answer (practice) or submission (exam), which the integration tests assert.
- **Logs:** two `console.error` calls in `src`, neither logs input, tokens or credentials.
- **Dependencies:** see [below](#dependency-advisories).

## Dependency advisories

Checked with `npm audit` on 2026-12-25 (#313). Fixed by updating: `vite` (critical, its development server),
`better-auth` (phone-number sign-in, which this site does not use), `parse5`, `minimatch` and `semver`.

Four "high" entries remain, all from two packages that Prisma 7 pins:

| Package | Advisory | Why it does not affect us |
| --- | --- | --- |
| `effect` (through `@prisma/config`) | Slow regular expression when compiling a schema | Only the Prisma command-line tool uses it, on our own configuration file. No visitor input reaches it. |
| `mysql2` (through `prisma`, and an optional database driver of `better-auth`) | SQL injection on a MySQL server in a particular mode | The project only connects to PostgreSQL, through `pg`. |

`prisma` and `@prisma/config` are listed because they contain these two. The fix is Prisma 8, a major version that needs
its own upgrade and testing. **Do not run `npm audit fix --force`**: it changes the major version of Prisma without that.

## Not done yet

- **Content-Security-Policy.** Next.js needs per-request nonces for its inline scripts, which turns static pages
  dynamic. Decide together with hosting (#148).
- **Shared rate limit for sign-in** (#204): the current limit is per server process.
