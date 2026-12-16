# Student flows: exam, practice, result, and account surfaces

> Issue #245. Brings the look of the public pages ([public-surfaces.md](public-surfaces.md), #230) to the screens a
> student works in: the timed exam, practice sessions, the result, and the account pages. Visual rules:
> [DESIGN.md sections 3, 6, 7 and 10](../../.claude/DESIGN.md). No grading, scoring, or API behaviour changed;
> every screen still receives the same data, and no answer key reaches the browser before submission.

## Where it lives

| File | Owns |
| --- | --- |
| `src/app/assessment-surfaces.css` | `.assessment-panel`, `.number-badge`, `.outcome-tile`, `.outcome-edge`, `.progress-ring-arc`, `.progress-meter-fill`, `.timer-chip`, `.navigator-tile`, `.navigator-check`. In the `components` layer, imported by `globals.css`. |
| `src/components/progress-ring.tsx` | `ProgressRing`: a decorative ring picturing a share, with readable text in the middle. `DurationDial` is now a `ProgressRing` too. |
| `src/features/exams/components/exam-workspace.tsx` | Sticky exam bar with an answered-share meter, question panel with number badge and task-type badge, previous/next step buttons under the task. |
| `src/features/exams/components/ExamCountdown.tsx` | The time inside a `.timer-chip`; in the last five minutes its edge turns `warning`. |
| `src/features/exams/components/SubmissionReview.tsx` | Answered share as a ring, answered/unanswered tiles, the "final" notice with an icon. |
| `src/features/questions/components/QuestionNavigator.tsx` | Tiles change colour within `fast`; a new check mark arrives within `base`; the legend shows a sample of each tile state. |
| `src/features/practice/components/practice-session.tsx`, `question-feedback.tsx`, `practice-summary.tsx` | Hero band with progress, question panel, outcome pill, explanation with an icon, summary ring and outcome tiles, review items with a coloured start edge. |
| `src/features/results/components/*` | Result hero band with facts (handed in, time taken, tasks), score ring, outcome tiles, review items with number badges and coloured edges, "what next" link cards. |
| `src/app/profil/page.tsx`, `src/app/istoriya/page.tsx`, `src/app/istoriya/[id]/page.tsx`, `src/features/account/components/history-list.tsx` | `PageHero`, cards with `.icon-badge`, `EmptyState` for an empty history, a ring per history entry with automatic points. |

## Motion tiers

- **Exam, practice, result review** are the focus tier (DESIGN.md §10.1). Every change is at most `base` and `sm`:
  the question entrance (already there), the submission panel rising in by `sm`, the score ring filling once, the
  meters moving when an answer is added, the check mark of a navigator tile, review items fading in when a filter
  changes. Nothing is staggered, looping, or scroll-linked, and hover only changes colour. The bars of the result
  summary used to grow one after another; that stagger was removed to stay inside the focus tier.
- **Profile and history** are the content tier (not listed in §10.1): `PageHero`, `.enter-stagger` for the history
  cards, `.card-lift` on history entries (whole card is one link), the history ring fills within `moderate`.
- **Finished results and the practice summary celebrate** (#256, the owner's request; a proposed DESIGN.md change, see
  [MOTION.md](../MOTION.md#proposed-designmd-changes)). Taking the exam and answering in practice stay in the focus tier.
  - The score ring fills over 1.2s (`.result-ring-arc`).
  - Whole-number points and the outcome counts count up (`CountUp`: the text is always the real number).
  - The outcome tiles rise in one after another (`.enter-stagger`).
  - The result bar grows segment by segment again (`.result-bar`).
  - At 80% or more, twelve coral sparks fly out once from the ring (`CelebrationSparks`, `src/components/celebration-sparks.tsx`).

  Everything runs once and ends within about 2 seconds.
- With reduced motion the rings, meters, counts, and check marks are simply in their final state, and there are no sparks.

## Accessibility

- Rings, meters, number badges and icon squares are `aria-hidden`; each pictures a fact written next to it
  (points, „Отговорени: N от M“, the task heading).
- Outcomes keep colour, icon, and words together; the coloured edge of a review item only repeats its label.
- The exam step buttons are named „Предишна задача“, „Следваща задача“ and „Към предаването“ so they do not clash
  with the navigator's „Назад“ / „Напред“. The save line under a task keeps a fixed minimum height, so the
  „Изчисти избора“ button appearing does not move the step buttons.
- On a phone the exam bar drops its „Пробна матура“ eyebrow to stay short.
- `tests/browser/exam.spec.ts` and `practice.spec.ts` run axe (WCAG 2.1 AA, serious and critical) on the exam
  workspace, the submission review, the result, the practice feedback, and the practice summary
  (`tests/browser/support/axe.ts`).
