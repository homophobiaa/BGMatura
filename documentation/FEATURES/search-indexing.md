# Search indexing

What search engines may list, and how private pages stay out of the index. Issue #144.

## Off until someone allows it

Every response carries `X-Robots-Tag: noindex, nofollow` unless the site was **built** with `SITE_INDEXING=allowed`
(`next.config.ts`). A preview, or a public site whose content is still being reviewed, therefore stays out of search
without anyone having to remember it. Set the variable on the production site when it is ready, and redeploy.
`npm run deploy:check` reports which of the two a live site does.

## Sitemap

`src/app/sitemap.ts` serves `/sitemap.xml`. It is built on every request (`connection()`), so
publishing or unpublishing shows up at once. The paths come from
`src/features/seo/server/indexable-pages.ts`, which reads the same public queries as the pages
themselves, so a draft never appears:

- the static public pages: `/`, `/uchi`, `/za-proekta`, `/literatura`, `/avtori`, `/balgarski-ezik`,
  `/testove`, `/matura`, `/poveritelnost`;
- published authors (`listPublishedAuthors`) and published works;
- lessons from `getLanguageCatalog`, so a published lesson under a draft topic or ancestor stays out;
- exams from `listPublicExams`, which already checks that every question is usable.

URLs are absolute, using the `SITE_URL` origin (`src/server/site-origin.ts`). Without `SITE_URL` the
sitemap is empty, rather than guessing a host from the request.

## Robots and noindex

`src/app/robots.ts` asks crawlers to skip `/admin`, `/api/`, `/matura/opit/`, `/rezultati/`,
`/istoriya`, `/profil`, `/vhod`, `/registraciya` and practice sessions (`/testove/uprazhnenie/{attempt}`).
When `SITE_URL` is set it also points to the sitemap.

That file is a request, not protection. Every private page also sends `robots: noindex` in its own
metadata, and each one enforces its own access checks: admin authorization, attempt cookies and
account sessions. A missing or unpublished learning page returns 404 with `noindex`.

Public detail pages carry a canonical URL on the `SITE_URL` origin: authors, works, lessons and exams.

## Tests

- `tests/integration/indexable-pages.test.ts`: published content is listed; drafts, hidden topics and
  private routes are not; unpublishing removes a page at once.
- `tests/browser/indexing.spec.ts`: `robots.txt`, absolute sitemap URLs on the configured origin, and
  `noindex` on private pages.
