# Learning publishing: from editor to public page

This page lets a contributor trace an author, work, topic, or lesson from the editor
form to its public page (#57, #59). It is an index: the rules live in the linked
documents and modules, and are not repeated here.

## Entities and relationships

| Entity | Relationships | Public route | Schema details |
| --- | --- | --- | --- |
| `Author` | has many `Work` | `/avtori`, `/avtori/{slug}` | [DATABASE.md — Authors](../DATABASE.md#authors) |
| `Work` | belongs to one `Author`; linked to questions | `/literatura`, `/literatura/{slug}` | [DATABASE.md — Literary works](../DATABASE.md#literary-works) |
| `Topic` | optional same-subject parent; has lessons and question links | `/balgarski-ezik` (language hierarchy), `/testove` | [DATABASE.md — Topics and subtopics](../DATABASE.md#topics-and-subtopics) |
| `Lesson` | belongs to one language `Topic`; versioned block content | `/balgarski-ezik/{slug}` | [DATABASE.md — Language lessons](../DATABASE.md#language-lessons), [learning-content.md](learning-content.md) |

Every entity has `status` (`DRAFT` or `PUBLISHED`) and `updatedAt`, which change together.

## Editor to database

`/admin/learning/{kind}` (`src/app/admin/(editorial)/learning/[kind]/`) →
`POST /api/admin/learning/{kind}` (`src/app/api/admin/learning/[kind]/route.ts`) →
feature service → `editorialMutation` (`src/server/editorial.ts`: authorization, Origin, serializable transaction) → PostgreSQL →
`refreshLearningPages` (`src/features/learning/server/refresh.ts`).

| Concern | Module |
| --- | --- |
| Drafts and their Zod input schemas | `src/features/literature/server/author-drafts.ts`, `work-drafts.ts`, `src/features/topics/server/topic-drafts.ts`, `src/features/language/server/lesson-drafts.ts` |
| Lesson block format | `src/features/learning/content.ts` |
| Publish and unpublish checks | `src/features/learning/server/publication.ts` (`*PublicationProblems`, `requirePublishedTopicAncestry`, `setLearningPublication`) |
| Deletion of unused drafts | `src/features/learning/server/deletion.ts` |
| Private preview reads | `src/features/learning/server/previews.ts`, `/admin/preview/{kind}/{id}` |
| Public-page refresh after a write | `src/features/learning/server/refresh.ts` |

The publish requirements per kind, the "unpublish before editing" rule, deletion
reference checks, and cache refresh are decided in
[editorial-operations.md](editorial-operations.md). The editor screens are in
[admin-editors.md](admin-editors.md).

## Where draft visibility and authorization are enforced

| Boundary | Enforced by |
| --- | --- |
| Admin API writes and reads | `requireAdmin` in each route, repeated with the exact-Origin check inside `src/server/editorial.ts` for direct service callers |
| Admin pages and previews | `requireAdminPage` (`src/features/admin/server/page-authorization.ts`); anonymous visitors are sent to sign-in |
| Status cannot be forged | Draft schemas never accept `status`; only `setLearningPublication` changes it |
| Public reads | Published-only server queries: `src/features/literature/server/catalog.ts`, `authors.ts`, `works.ts`, `src/features/language/server/published-lessons.ts`, `lessons.ts`, `src/features/topics/server/visibility.ts` (a draft ancestor hides every descendant) |
| Safe rendering | `LearningContent` and `StudyText` (`src/components/learning-content.tsx`), shared by previews and public pages; no raw HTML, unsafe links fail closed ([public-learning.md](public-learning.md#safe-rendering)) |

Public pages read per request, so there is no publication cache to clear beyond the
route refresh. A page that is no longer published returns the not-found view with
`noindex`.

## Verification

| What | Where |
| --- | --- |
| Authorization, drafts, publication checks, ancestry, deletion, concurrency | `tests/integration/admin-editorial.test.ts`, `tests/integration/admin-student-boundary.test.ts` |
| Published-only public reads | `tests/integration/authors.test.ts`, `works.test.ts`, `topics.test.ts`, `lessons.test.ts`, `public-lessons.test.ts`, `literature-catalog.test.ts` |
| Refresh targets | `src/features/learning/server/refresh.test.ts` |
| Editor UI: create, publish, unpublish, delete, lesson blocks | `tests/browser/admin-editor.spec.ts` |
| Full journey on desktop, tablet and mobile: create and publish an author, work, topic and lesson; an anonymous reader sees the full content and safe links; unpublishing removes the pages and catalog entries | `tests/browser/admin.spec.ts` |
| Public navigation, draft slugs, rendering without JavaScript | `tests/browser/learning.spec.ts` |

```sh
npm test
npm run db:test:start
npm run test:integration -- tests/integration/admin-editorial.test.ts
npm run test:e2e -- tests/browser/admin.spec.ts tests/browser/admin-editor.spec.ts
```
