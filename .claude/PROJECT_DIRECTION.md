# BG Matura — Project Direction

> **Status:** Product direction v2.0  
> **Last updated:** 2026-12-25  
> **Purpose:** Define what BG Matura is, who it serves, what the first release must accomplish, and the boundaries that keep implementation focused. This document is the source of truth for planning features and creating GitHub issues. It is **not** an implementation guide, coding-style guide, or agent instruction file.

## 1. Product at a glance

**BG Matura** is a Bulgarian-language web platform for preparing for the 12th-grade **Държавен зрелостен изпит по български език и литература (ДЗИ по БЕЛ)**.

Its value is to bring **studying, practicing, realistic exam simulation, and understandable feedback** into one straightforward, modern place. Students should be able to use the core experience for free and without mandatory registration. Signing in is optional and only ever adds to it: a student who wants their results kept across devices can sign in (section 4.8).

**Product promise:** A student can find what to study, practice it, take a representative exam, and understand what they got right or wrong.

**What changed in v2:** A БЕЛ teacher wants to use the platform with a class and supplied a question bank, study material and suggestions. BG Matura stays a **study and practice** platform. The supplied, teacher-confirmed material replaces the content we drafted ourselves, and one classroom capability is added after the first release: tests a teacher gives to a class (section 4.9). The teacher's other suggestions are recorded in section 11 with the reason each one waits.

**Initial audience:** Bulgarian 12th-grade students preparing for the БЕЛ matura, including 11th-grade material the exam covers. After the first release, also the teacher of such a class.

**Initial scope:** БЕЛ only. Other subjects and exams are excluded.

**Target:** Work toward a usable release for preparation ahead of the **May 2027** exam period; this is a planning target, not a hard delivery promise.

## 2. Guiding principles

1. **Exam preparation first.** Every major feature must directly help a student learn, practice, simulate, or review БЕЛ exam material.
2. **Accuracy over volume.** A smaller, verified question bank with clear explanations beats thousands of unreliable or AI-generated items.
3. **Start without friction.** Public lessons, questions, and practice should be accessible without student signup. An optional sign-in may add saved history, but it never gates learning, practice, or exams.
4. **Explain, don't just score.** Feedback must help users understand their mistakes.
5. **Honest assessment.** Do not present self-assessed or ungraded written work as if it received an official score.
6. **One coherent system.** Practice tests and simulated exams share a reusable question bank and grading foundation.
7. **Content is manageable without code.** Admins must be able to add and maintain core learning material and questions via an admin panel.
8. **Keep the MVP narrow.** Avoid engagement gimmicks, AI features, and extra products until the core loop works.
9. **Mobile-friendly and fast.** Usable on a phone, comfortable on desktop, with readable Bulgarian typography.
10. **Design for change without premature complexity.** Keep clean separation of concerns while avoiding microservices and speculative abstractions.

## 3. The core student journey

1. Student opens BG Matura and immediately sees the learning and practice options.
2. Student browses **Литература** or **Български език** to study a specific topic.
3. Student starts a topic-based interactive practice test.
4. After each practice answer, the student sees whether it is correct and why.
5. Student can repeat only the questions they got wrong.
6. Student can take a timed **Пробна матура** with exam-style navigation and delayed feedback.
7. Student submits and reviews a result containing scores where grading is reliable, unanswered/ungraded items, correct answers where applicable, and explanations.
8. Student can return to the relevant lessons and try again.

**MVP core loop:** **Learn → Practice → Get feedback → Simulate exam → Review mistakes → Learn again.**

The loop works for anonymous visitors. Optional student profiles (section 4.8) extend it by keeping results across devices, and are built after the anonymous loop works (milestone M7). The MVP does **not** need long-term personalized analytics or automated recommendations to deliver this loop.

## 4. Confirmed MVP capabilities

Areas 4.1–4.8 are **in scope for the first release**; area 4.9 follows it. The support behaviors in each section are part of making them useful, not separate product expansions.

### 4.1 Каталог с произведения — literature catalog

- Browse literary authors and works relevant to the current БЕЛ curriculum and exam specification.
- Author entries with essential context and linked works.
- Work entries with structured study material: author, genre, summary, key themes, characters where applicable, important ideas, and interpretation notes.
- Clear cross-links between authors, works, and related material.
- The catalog follows the supplied programme of 9 themes and 27 works for grades 11 and 12.
- Find content through simple search, filtering, or well-organized navigation.
- Admins can create, edit, and publish entries.

**Not required:** Full book hosting, audio narration, user annotations, sophisticated semantic search.

### 4.2 Български език — language learning

- Browse language topics and subtopics relevant to the БЕЛ exam.
- Read concise lessons containing rules, explanations, and illustrative examples.
- Move from lessons into related questions/practice.
- Admins can create, edit, and publish lessons and topic organization.

**Not required:** A full Bulgarian grammar encyclopedia, video courses, automated writing tutor.

### 4.3 Интерактивни тестове — practice tests

- Start practice by topic/category, based on a shared question bank.
- Choose several topics or works at once and the number of questions; show how many are available and never repeat a question within a session.
- Retry only the questions answered incorrectly.
- Keep a question's reading passage, image or diagram available while answering, on a phone too.
- Answer supported question types through an intuitive interface.
- Receive immediate grading when an answer can be assessed reliably.
- Navigate the session and finish it with a clear summary.
- Support repeated practice; no student account required.

**Not required:** Adaptive testing, spaced repetition, streaks, global rankings.

### 4.4 Обяснения към отговорите — answer explanations

- Every automatically graded question intended for public use has a correct answer/accepted-answer definition and a meaningful explanation.
- Practice mode shows feedback after the answer; exam mode delays feedback until submission.
- Explain the correct reasoning, not merely show a green/red indicator.
- Where a question cannot be objectively auto-graded, clearly explain the limitation and provide appropriate reference guidance instead.

### 4.5 Пробна матура — exam simulation

- Offer curated, explicitly labeled **practice exam sets** built from the shared question bank.
- Provide an exam-like experience with a timer, question navigation, ability to revisit answers, and final submission.
- Keep exam answers and correct answers hidden until the attempt is submitted.
- Preserve an active attempt across accidental refreshes or navigation where feasible, without relying on registration.
- Align the exam composition, duration, and scoring with the **official specification applicable to the targeted exam year**, not hard-coded assumptions about previous years.
- A single module of an official exam may be offered as a **partial exam**, labelled as partial and never presented as a complete matura.
- Clearly distinguish **official past papers**, **adapted questions**, and **original practice exams** when such material is used.

**Not required:** Automated creation of unlimited randomized exams or an official-equivalent certification of performance.

### 4.6 Резултати — results and review

- Show an attempt summary: questions answered, correct/incorrect where determinable, scored points, and ungraded/pending-self-review components.
- Allow question-by-question review with the user's submitted answer, reference/correct answer where relevant, and explanation.
- Show an honest scoring basis: if essays or extended responses are not professionally graded, do **not** pretend the user has a complete official 100-point result.
- Let the student return to related lessons or begin another attempt.
- Protect results against casual enumeration: session-bound access or unguessable result links; do not expose answer details to unrelated visitors.
- Optional (section 4.8): a student who signs in keeps their submitted results and sees them on any device; the anonymous attempts from the current browser are attached to the account on sign-in.

**Not required:** Progress dashboards, percentile rankings, predictive exam grades. Results stay available without an account in the browser that produced them.

### 4.7 Административен панел — admin panel

- Private, server-authorized admin access.
- Create, read, update, draft, preview, publish/unpublish core content: authors, works, topics, lessons, questions, and exams.
- For questions, manage prompt, type, options/accepted answers, points, topic links, explanation, and status.
- For exam sets, choose questions, define order and applicable scoring, and preview before publication.
- Validate data and prevent incomplete or malformed public content.
- Support basic filtering/search for managing growing content.

**Not required:** Multi-organization CMS, editorial approval workflow, complex role hierarchy, bulk AI content generation.

### 4.8 Незадължителен профил — optional student profile

- Signing in is **optional**, never required to learn, practice, take an exam, or see a result. There is no sign-up wall anywhere.
- Sign-in uses Google, the same provider as the admin panel. No passwords are stored.
- A signed-in student keeps their submitted results (**Моята история**) and can open them on any device. The anonymous attempts from the current browser are attached to the account on sign-in.
- After a result, an anonymous student may be offered, calmly and dismissibly, to sign in to keep it.
- Data minimization: only the name and verified email that Google provides; no profile image, no extra profile fields. A Bulgarian privacy notice states what is kept, why, and for how long, and a student can delete their account and data.
- Minors: the approach is recorded in the authentication documentation, and any legal or privacy review needed before release is completed first.
- Administration stays separate: administrators are still limited to the approved allowlist, and a student account can never reach the admin area.

**Not required:** Passwords or email registration, teacher or classroom accounts, social features, progress dashboards, rankings, personalized recommendations.

### 4.9 Тест за клас — teacher tests (after the first release)

This is separate from the public Пробна матура and starts only after the site is online. The teacher has confirmed they want it.

- A teacher chooses questions, points, an availability period, a time limit and the number of attempts, and gives the test to a class.
- Students take the test through controlled access. Until the teacher releases the results they see only that their answers are saved, never whether an answer is correct.
- The server locks an attempt at submission or at the deadline.
- The teacher marks written answers, with points and a comment; unmarked answers stay pending and never count as zero.
- The teacher decides when results and solutions are released, and can see and export them.
- Build on the existing attempts, autosave, grading and snapshots rather than a second engine.

**Decide before building:** how students join (name, code or account), what personal data is kept about minors and for how long, and who may hold a teacher role.

**Not required:** School administration, timetables, gradebooks, parent accounts.

## 5. Exam and scoring integrity

The platform must be **exam-informed**, not merely a collection of generic quizzes.

- Use the official МОН curriculum, exam model/specification, and scoring criteria for the relevant school year as editorial references.
- Treat the exact question counts, point distribution, exam duration, and task types as **versioned exam configuration**, subject to yearly verification.
- Support a future-proof content model for multiple-choice, short response, extended response, and argumentative writing, even if only some types can be automatically scored at launch.
- **Objective answers:** grade deterministically on the server.
- **Short free text:** only auto-grade when the accepted-answer rules are explicit and reliable; normalization must not silently change meaning.
- **Extended responses and essays:** provide prompts, reference guidance, and transparent self-review or ungraded status in the MVP. No fake machine-assigned official scores.
- Preserve the original question/scoring version used in an attempt so editing content later does not rewrite old results.
- Review usage rights and attribution before republishing official questions, passages, or other copyrighted material.
- Practice questions reveal their answers and are known to the developers, so they must never be used in a graded class test. Graded tests use questions the teacher adds separately, which must not appear in practice, search or public pages.

## 6. Technical direction (decisions, not coding instructions)

| Area | Direction |
| --- | --- |
| App architecture | **One full-stack Next.js application** using the App Router |
| Language | **TypeScript** |
| Frontend | React via Next.js |
| Styling | Tailwind CSS and shadcn/ui |
| Database | **PostgreSQL** |
| ORM | **Prisma** |
| Input validation | Zod |
| Forms | React Hook Form when appropriate |
| Server features | Next.js Server Components, Server Actions, and Route Handlers as appropriate |
| Authentication | Better Auth. **Admin authentication required**; student sign-in optional, never required |
| Hosting direction | Vercel for the application and Neon for PostgreSQL, with separate development and production databases (`documentation/HOSTING.md`) |

**Architectural principles:**

- No separate ASP.NET backend for this project.
- No unnecessary microservices or independently deployed API at MVP stage.
- Keep database access, grading, authorization, and privileged operations server-side.
- Do not expose correct answers before exam submission.
- Keep one database. Answer keys stay server-side and are read only by grading and editorial code; separate databases for keys and explanations are not planned for practice content. Revisit this when designing teacher tests.
- Public learning pages should be fast, indexable, and SEO-friendly.
- Structure the app so content, questions, exam attempts, and presentation are separable concerns.
- Secure admin mutations server-side, regardless of what the UI hides.

## 7. Conceptual data domains

These are **planning entities**, not a frozen physical schema or instruction to make exactly one table per item.

**Learning content**
- Authors
- Literary works
- Language/literature topics and subtopics
- Lessons/content blocks

**Assessment**
- Questions and question types
- Answer options or accepted-answer rules
- Question-to-topic/work associations
- Exam definitions and ordered exam questions
- Grading criteria, explanations, publication/source metadata

**Sessions and results**
- Practice/exam attempts
- Submitted answers
- Scoring/evaluation status and result access
- Version/snapshot information necessary to keep submitted results stable

**Administration**
- Admin identity/session and permissions
- Draft/published status
- Created/updated metadata

**Optional student accounts**
- Student identity and session (name and verified email only)
- Link between an account and its attempts

A question may belong to multiple topics. Practice tests and exams should use the same bank, not duplicate question records. The schema must handle both objectively graded and ungraded written responses.

## 8. Public information architecture

**Proposed user-facing routes** (labels and exact URLs may be refined during design):

- `/` — homepage / entry into preparation
- `/literatura` — works catalog
- `/avtori/[slug]` — author details
- `/literatura/[slug]` — work details
- `/balgarski-ezik` — language topics
- `/balgarski-ezik/[slug]` — lesson details
- `/testove` — choose practice topic
- `/testove/[id]` — practice session
- `/matura` — available simulations
- `/matura/[id]` — exam session
- `/rezultati/[id]` — result review
- `/admin/*` — protected editorial dashboard

The public product is **in Bulgarian**. Route slugs and internal code conventions may use Latin characters for developer ergonomics.

## 9. Content strategy and minimum launch quality

**Content quality is the principal product risk.** The website is not useful if its question bank is small, wrong, inconsistent, or poorly explained.

The teacher-supplied bank (524 active questions, 97 needing review, language rules and notes on works) is the main content source. We no longer write a question bank ourselves.

- Import it as **unpublished drafts** through a repeatable importer. The teacher has approved the 524 active questions, so they may be published in bulk once the import checks pass and any passage or image they need is in place. Anything else is published only after the teacher or an approved editor confirms it.
- The teacher has allowed the package to be published and is credited by name as the author of its original tasks. Official exam questions and other people's texts and images keep their own source and rights.
- The 97 questions needing review stay unpublished until the site is ready and someone reviews them.
- Move our earlier AI-drafted content to draft as confirmed content replaces it. Delete nothing, and never leave the public catalog empty.
- Each published question has a source, topic or work links, a confirmed answer or appropriate assessment guidance, and an explanation.
- Review materials against the current official exam model, and label original, adapted and official content.
- The repository is public: supplied archives, questions, answer keys and explanations never enter it. Content lives in the database.

There is no fixed question quota for launch. Coverage and correctness outrank numbers.

## 10. UX direction

- Modern, simple, and student-focused — not a generic school portal. Distinctive and enjoyable enough that students want to come back.
- Bulgarian navigation, plain language, short paths to useful action.
- Responsive/mobile-friendly layout, without compromising desktop exam-taking.
- Visual clarity for answers, corrections, and remaining exam time.
- Accessible contrast, keyboard support, and readable content formatting.
- No mandatory sign-up wall for learning or practice.
- Expressive visuals and motion are welcome where they help or delight. They never get in the way of reading or answering, and learning is never buried under dashboards or gamification.

The main navigation should make **Учи**, **Тестове**, and **Пробна матура** easy to find, with literature and language content discoverable from learning pages.

## 11. Out of scope

### Suggested by the teacher, waiting

| Suggestion | Why it waits | Reconsider when |
| --- | --- | --- |
| Live classroom game (room code, host screen, ranking) | The teacher already has a working tool for it, and it needs real-time infrastructure that nothing else here uses | The teacher asks to move live games to BG Matura |
| Native Android and iOS apps | The website works on phones; two more apps would delay everything else | The website has been used by a real class |
| Separate databases for questions, keys and explanations | One database with server-only keys is enough for practice content | Designing teacher tests (section 4.9) |
| Paid domain | Needs the school's approval of the name and budget, and the school buys it | After a class has tried the site |

If the project is graded on any of these, amend this section first.

### Not planned

Do **not** create GitHub issues for the following unless scope is deliberately revised:

- Other matura subjects; exams for lower grades
- Long-term progress analytics and dashboards (optional student profiles with saved results are in scope; see section 4.8)
- Personalized/adaptive learning, weak-topic recommendations, revision planning
- AI-generated questions, AI essays scoring, AI chatbot/tutor
- Flashcards, spaced repetition, streaks, achievements, leaderboards
- Payments, subscriptions, advertising, monetization
- School management beyond the class tests in section 4.9
- Social sharing/community features
- Audio/video courses, full book hosting
- Microservices, unnecessary external APIs

## 12. Delivery milestones and outcomes

### Current plan (from 2026-12-25)

M1–M4 are built and work locally. The remaining work, in order:

1. **Teacher's content.** Import, review and publish it, and demote our own drafts (issue #283).
2. **Look, feel and better practice.** The site works but is plain; make it distinctive and enjoyable (issue #308). This includes the practice improvements in section 4.3. It runs alongside step 1 and starts with choosing a visual direction (#292), which then updates `DESIGN.md`.
3. **Site online.** A deployment the teacher and a class can try (#148, #150). It may come first, because it does not depend on steps 1 and 2.
4. **Teacher tests** (section 4.9). The teacher wants to use the site for learning, practice and tests.
5. **Suggestions that wait** (section 11), only if they are reconsidered.

The milestones below describe the original outcomes.

These milestones are **outcome-based planning units** for later conversion into GitHub epics/issues. They are not prescriptive task tickets.

### M1 — Working foundation

**Outcome:** A deployable Next.js application connected to PostgreSQL, with the basic site shell and protected admin entry.

Includes foundational project setup, database/migration workflow, authorization boundary, and public/admin layout.

**Done when:** An admin can securely access an admin area; public pages load; the app can perform a server-side database operation in development and a representative hosted environment.

### M2 — Publishable learning content

**Outcome:** Editors can publish structured Bulgarian language and literature content that students can navigate and read.

Includes author/work relationships, topics, lessons, content forms, publishing, and public browsing/search.

**Done when:** An admin can create and publish a complete author/work entry and a language lesson; a student can discover and read both on mobile or desktop.

### M3 — Question bank and practice engine

**Outcome:** Editors create high-quality questions; students answer them in interactive topic-based tests and receive useful explanations.

Includes question types, admin question editor, validation, topic links, presentation, answer submission, deterministic grading, and practice feedback.

**Done when:** An admin creates and publishes a supported question; a student can find it through relevant practice, answer, and see accurate feedback and explanation.

### M4 — Exam simulation and review

**Outcome:** A student completes a timed practice matura using the shared bank and reviews an honest result.

Includes curated exam sets, ordering, timer, navigation, safe answer persistence, submission, grading status, and per-question result review.

**Done when:** A student can finish a representative mixed-question exam, recover from a refresh, submit once, and view correct/incorrect/ungraded distinctions without premature answer disclosure.

### M5 — Content completion, verification, and public release

**Outcome:** A stable, polished, useful free MVP is publicly available with trustworthy exam-relevant content.

Includes editorial QA, representative coverage, mobile/desktop testing, admin/security testing, performance, indexing metadata, basic operational readiness, and deployment.

**Done when:** The public experience works end-to-end; content has been checked against current materials; the platform has enough meaningful content to practice and simulate exams; critical flows are not broken.

## 13. How to derive GitHub issues from this document

Another AI or contributor can translate this direction into GitHub issues using these rules:

1. **Create issues only for the current step of the plan in section 12**, reasonably sized and independently verifiable. Do not generate a backlog for later steps.
2. **Map every issue to a specific requirement or enabling dependency** in this document. If it cannot be mapped, challenge whether it is MVP scope.
3. **State an observable outcome and acceptance criteria** for each issue. Avoid vague tickets like “build backend” or “improve UI.”
4. **Declare dependencies** only where necessary (e.g. questions before practice sessions, practice/attempt foundations before exams).
5. **Separate content entry from feature implementation.** “Build the lesson editor” and “write/review Bulgarian grammar lessons” are different deliverables.
6. **Do not silently decide open product questions.** Surface materially different choices as explicit decisions before creating dependent work.
7. **Prioritize one vertical slice early:** admin creates a question → it is stored/published → student answers → server grades → explanation appears.
8. **Preserve boundaries and non-goals.** Do not turn optional future enhancements into required issues.
9. **Test actual behavior.** Cover grading correctness, answer visibility, result privacy, admin authorization, exam recovery, and content publication.
10. **Keep technology versions and code conventions out of the project direction.** Those belong in a later technical design and `CLAUDE.md`.

**Suggested issue fields:** title, objective, user/admin scenario, scope, acceptance criteria, dependencies, priority, milestone, and out-of-scope notes (when useful).

## 14. Decisions deliberately left open

These choices should be resolved close to implementation rather than asserted as product facts:

- Whether the project is graded, and on which parts; not important for now (#272).
- Whether question/exam attempts use database-backed anonymous sessions, signed tokens, or a hybrid; required properties are privacy, persistence, and refresh recovery. Optional accounts (section 4.8) do not change this: anonymous attempts stay the default and are attached to a student's account on sign-in.
- Final physical database schema and content-editor approach (Markdown/rich text).
- Details of short-answer normalization and which written items can be graded reliably.
- How essays and ungraded written responses are entered and reviewed in the first public exam UI.
- Exact official exam blueprint for the target year, subject to verification of current МОН materials.
- The product's public name and domain, if the school prefers another.

These are **open implementation/product details**, not permission to expand the MVP.

## 15. Scope-change rule

A proposed new feature should answer **yes** to at least one of:

- Is it necessary for the core Learn → Practice → Simulate → Review loop?
- Is it necessary to safely and accurately publish/administer that loop?
- Is it necessary for a minimally usable public release?
- Is it part of teacher tests (section 4.9), once the first release is online?

If not, put it in a post-MVP backlog. If a new feature conflicts with the explicit exclusions in §11, amend this file deliberately before treating it as MVP work.

---

**One-sentence north star:** *BG Matura helps Bulgarian students prepare for the БЕЛ matura through accurate study material, interactive practice, realistic exam simulations, and clear explanations — with minimal friction and no misleading scores — and lets their teacher test a class with the same tools.*
