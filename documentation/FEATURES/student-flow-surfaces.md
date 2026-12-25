# Student flows: exam, practice, result, and account surfaces

> Issue #245. Brings the look of the public pages ([public-surfaces.md](public-surfaces.md), #230) to the screens a
> student works in: the timed exam, practice sessions, the result, and the account pages. Visual rules:
> [DESIGN.md sections 3, 6, 7 and 10](../../.claude/DESIGN.md). No grading, scoring, or API behaviour changed;
> every screen still receives the same data, and no answer key reaches the browser before submission.

## Where it lives

| File | Owns |
| --- | --- |
| `src/app/assessment-surfaces.css` | `.assessment-panel`, `.progress-ring-arc`, `.timer-chip`, `.navigator-tile`, `.navigator-check`, the exam desk (`.exam-*`) and the result (`.result-*`, `.study-next`, `.topic-results`). In the `components` layer, imported by `globals.css`. |
| `src/components/progress-ring.tsx` | `ProgressRing`: a decorative ring picturing a share, with readable text in the middle. |
| `src/features/exams/components/exam-workspace.tsx` | The exam desk since #303: see [exam-pages.md](exam-pages.md#the-active-exam). |
| `src/features/exams/components/ExamCountdown.tsx` | The time inside a `.timer-chip`; in the last five minutes its edge turns `warning`. |
| `src/features/exams/components/SubmissionReview.tsx` | Counts, boxes of the unanswered and the marked tasks, the "final" notice. |
| `src/features/questions/components/QuestionNavigator.tsx` | Only the admin preview of an exam uses it since #303. |
| `src/features/practice/components/*` | The notebook sheet on a landscape since #301: see [practice.md](practice.md#layout-and-feedback-motion-187-301). |
| `src/features/results/components/*` | The result on the exam paper since #303: see [exam-pages.md](exam-pages.md#the-result). |
| `src/app/profil/page.tsx`, `src/app/istoriya/page.tsx`, `src/app/istoriya/[id]/page.tsx`, `src/features/account/components/history-list.tsx` | `PageHero`, cards with `.icon-badge`, `EmptyState` for an empty history, a ring per history entry with automatic points. |

## Motion tiers

- **Exam, practice, result review** are the focus tier (DESIGN.md §10.1). Nothing moves while a task is read or
  answered; the only movement is the essential feedback of an answer or a save.
- **Profile and history** are the content tier (not listed in §10.1): `PageHero`, `.enter-stagger` for the history
  cards, `.card-lift` on history entries (whole card is one link), the history ring fills within `moderate`.
- **Finished exam results celebrate** (#256, the owner's request; a proposed DESIGN.md change, see
  [MOTION.md](../MOTION.md#proposed-designmd-changes)). Taking the exam and answering in practice stay in the focus tier.
  - The sun behind the paper climbs for 2.4s to the share of points (`SunriseLandscape`).
  - Whole-number points count up (`CountUp`: the text is always the real number).
  - At 80% or more, twelve coral sparks fly out once from the number (`CelebrationSparks`, `src/components/celebration-sparks.tsx`).

  Everything runs once and ends within about 3 seconds.
- With reduced motion the sun, rings, counts, and check marks are simply in their final state, and there are no sparks.

## Accessibility

- Rings, meters, and icon squares are `aria-hidden`; each pictures a fact written next to it
  (points, „Отговорени: N от M“, the task heading).
- Outcomes keep colour and words together, never colour alone.
- On a phone the exam bar shows the time, a save icon (words only when a save failed) and the list button.
- `tests/browser/exam.spec.ts` and `practice.spec.ts` run axe (WCAG 2.1 AA, serious and critical) on the exam
  workspace, the submission review, the result, the practice feedback, and the practice summary
  (`tests/browser/support/axe.ts`).
