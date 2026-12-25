# Accessibility and responsive layout (#141)

What is checked automatically, what was checked by hand on 2026-12-15, and what is still open. Rules for building
interfaces live in `.claude/DESIGN.md`; this file records verification.

## Automated checks (run in CI)

Browser tests run in three Playwright projects: desktop, tablet (820 px) and mobile (Pixel 7). Each scan fails on any
*serious* or *critical* axe violation (WCAG 2.1 AA).

| Area | Spec | Also checks |
| --- | --- | --- |
| Home, Учи, catalogs, author/work/lesson pages, timeline, practice topics, mock exams, about | `tests/browser/motion.spec.ts` | no layout shift while scrolling, frame budgets, keyboard scrolling, skip link |
| Exam screen, submission review, result | `tests/browser/exam.spec.ts` | keyboard step buttons, recovery |
| Practice feedback and summary | `tests/browser/practice.spec.ts` | |
| Search, sign-in, sign-up, privacy, not-found, admin start page and editors | `tests/browser/accessibility.spec.ts` | no horizontal scroll |
| Admin start page with a long recent title | `tests/browser/admin.spec.ts` | no horizontal scroll at 375 px |

## Manual audit, 2026-12-15

Done on the development database with the full starter content (`npm run db:seed:starter`), at 375 px and 1280 px.

- **Layout:** every public page type and every admin list/editor page was checked for horizontal overflow and for
  interactive targets under 24×24 px (WCAG 2.5.8; inline text links excepted). One bug was found and fixed: the admin
  start page was about 2300 px wide on phones (#250). The only small targets are the homepage demo's radio inputs,
  whose labels make the real target larger.
- **Keyboard:** Tab order on a catalog page is skip link → logo → navigation → search → account, all with a visible focus ring.
  The skip link moves focus to `#main-content`. Below 1024px the sections follow the header, in the bar at the
  bottom; `scroll-padding-bottom` keeps a focused control above it (`tests/browser/motion.spec.ts`). Answer controls, the question navigator and the submission review are
  covered by the exam and practice specs.
- **Labels and feedback:** no form control on the public catalog filters lacks a label. Correct, incorrect and
  self-review outcomes use text and icons, not colour alone (`src/features/results/outcome.ts` labels).
- **Screen readers:** the exam timer announces at fixed intervals, not every second (see
  `documentation/FEATURES/exam-countdown.md`). No real screen-reader session (NVDA/VoiceOver) has been recorded yet;
  do one before launch as part of #150.
