# Grading service

Authoritative scoring lives in `src/features/questions/server/`. Practice and exam
flows call these functions; scores are never calculated in routes or in the browser,
and answer keys never reach Client Components. Every module imports `server-only`.

All graders take a server-side `QuestionDefinition` and a validated `SubmittedAnswer`
and return an `Evaluation` (`scored`, `ungraded`, or `self-review`, see
`src/features/questions/evaluation.ts`).

## Multiple choice

`gradeMultipleChoice(definition, submittedAnswer)` in `grade-multiple-choice.ts`.

| Submission | Result |
| --- | --- |
| Selected option is the correct one | `scored`, full configured points |
| Selected option is another offered option | `scored`, 0 points |
| No option selected (`selectedOptionId: null`) | `scored`, 0 points |
| Option the question does not offer, wrong question id, or wrong answer type | throws `InvalidSubmittedAnswerError` |
| Definition is not gradable | throws `InvalidQuestionDefinitionError` |

A missing answer is a legitimate zero, while an unknown option identifier is an
invalid submission that the calling server entry point should reject rather than
score. A definition is not gradable when its maximum is negative or not finite, its
option identifiers repeat, or its correct option is not among the options. Option
identifiers match exactly; there is no trimming or case folding.

Points are the configured maximum, awarded all-or-nothing, so earned points can
never exceed the maximum.

## Short response

`gradeShortResponse(definition, submittedAnswer)` in `grade-short-response.ts`, using
`normalizeShortResponse` from `normalize-short-response.ts`. The normalization and
matching rules, with Bulgarian examples, are decided in
[short-response-grading.md](short-response-grading.md); this service implements them
and nothing more. A question with `caseSensitive` is compared with
`normalizeCaseSensitiveShortResponse` instead, which keeps case.

| Question configuration and response | Result |
| --- | --- |
| Objective, response equals an accepted answer after normalization | `scored`, full configured points |
| Objective, any other response, including an empty one | `scored`, 0 points |
| Objective, response has Latin letters but no accepted answer does | `ungraded`, `not-auto-gradable` |
| Objective, no usable accepted answers | `ungraded`, `answer-rules-unavailable` |
| Written assessment, `self-review` | `self-review` |
| Written assessment, `ungraded` | `ungraded`, `not-auto-gradable` |
| Wrong question id or answer type | throws `InvalidSubmittedAnswerError` |
| Maximum points negative or not finite | throws `InvalidQuestionDefinitionError` |

An ungraded or self-review result never carries points, so mixed results cannot
count these questions as scored.

## Written responses and essays

`evaluateWrittenResponse(definition, submittedAnswer)` in `evaluate-written-response.ts`
handles extended responses and argumentative writing. It never scores them. It
returns a `WrittenResponseReview` for the attempt flow to record:

| Field | Meaning |
| --- | --- |
| `questionId`, `submittedText` | Which question was answered and the text exactly as written |
| `evaluation` | `self-review` for a `self-review` question, otherwise `ungraded` (`not-auto-gradable`) |
| `referenceGuidance` | The editor's guidance, shown after submission |
| `rubric` | The editor's optional criteria; empty when none exist |

Rubric criteria may carry `indicativePoints` copied from the official rubric. These
guide the student's own assessment and are never added to a score. The review has no
earned or maximum points and its evaluation matches the shared `Evaluation` contract,
so a mixed result cannot count a written item as correct or fully scored: only
`scored` evaluations contribute points. A wrong question id or answer type throws
`InvalidSubmittedAnswerError`; duplicate rubric identifiers or invalid indicative
points throw `InvalidQuestionDefinitionError`. An empty submission is still recorded
without a score.

Persisting these reviews with an attempt belongs to the attempt and result issues;
this service only produces what is recorded.
