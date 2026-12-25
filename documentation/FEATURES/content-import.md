# Importing a question package

`scripts/import-question-bank.ts` reads a supplied package of questions, keys, explanations and a catalog, and
stores it as drafts (#278). A separate step publishes the questions its author approved.

> The repository is public. The package, its settings file and any text from it stay outside the repository or in the
> git-ignored `.local/imports/`. The command refuses any other folder in the repository, and it never prints
> question text or answers. Tests use only the invented package in `tests/fixtures/question-package.ts`.

## Running it

```
node scripts/import-question-bank.ts --source <key> --path <folder> --dry-run
node scripts/import-question-bank.ts --source <key> --path <folder>
node scripts/import-question-bank.ts --source <key> --path <folder> --publish-approved --dry-run
node scripts/import-question-bank.ts --source <key> --path <folder> --publish-approved
```

- `<key>` names the package in the database (`ContentSource.key`). Always use the same key for the same package.
- The database is `DATABASE_URL` from `.env.local`. Writing to one that is not on this computer also needs
  `--confirm-target <host>`, and the project owner's approval.
- A dry run does all the work in a transaction and rolls it back, so its report is exactly what an import would do.
  To look at the shared database this way, its migrations must be up to date.

## The settings file

`.local/imports/<key>.settings.json` holds what the package does not say. The format is
`src/features/content-import/settings.ts`; an invented example is `syntheticSettings` in the test fixture.

| Setting | Meaning |
| --- | --- |
| `title`, `receivedOn`, `rightsNote`, `locationNote` | The `ContentSource` record |
| `authorName` | Credited publicly for original tasks and recorded as the editor |
| `literatureSection` | The section whose questions belong to literature. All others are language questions. |
| `sectionTopics` | Language section → slug of an existing topic. Without it, a topic with the section's name is used or created. |
| `sources` | How a question's `source` text is classified: start of the text, origin, and whether we may publish it. **Without a rule it is "adapted" with unclear rights.** |
| `images` | Pictures we may use, with description, credit and licence. Others are not imported. |
| `argumentativeWriting` | Written tasks that are a whole essay |
| `acceptedDuplicates` | Repeated questions that an editor decided to keep |
| `approval` | Who approved the main part of the package, and when |

## What is read

| Folder | Use |
| --- | --- |
| `data/` | The main part, which the author approved |
| `additional/` | Items to review or rewrite. Imported as drafts, never published by this command. |
| `public/` | Pictures named in the settings |
| anything else | Never opened, including unverified drafts |

Everything is checked before the first write: known types and fields, one key and one explanation of the same version
for every question, choice keys in range, existing references. Any problem stops the import with a list of ids.
Rule texts and exam modules are only checked here; lessons come in #282, and an exam is created from
bank questions as described in [exam-pages.md](exam-pages.md#past-papers-as-partial-exams). The `shuffle` field
is accepted and ignored, because the site shows options in their stored order.

## Importing again

Every imported record keeps its package id, version, and `importedHash`: a hash of what the import wrote.

| Report | Meaning |
| --- | --- |
| new | Created as a draft |
| changed | A draft exactly as the last import left it, updated |
| unchanged | Nothing to do |
| kept | An editor changed, reviewed or published it, and the package has nothing newer |
| conflict | The same, but the package has a newer version. Compare them by hand; the import never overwrites it. |

- A document in the package has no id, so a passage is identified by the first question that uses it, for example `Q3#1`.
- A work that was on the site before is linked, and only its empty notes are filled, only while it is a draft.
- Records that disappear from the package are reported and left alone. An imported record that is deleted comes back
  with the next import, so keep unwanted ones as drafts.
- Repeated questions, inside the package or already in the bank, are reported for an editor to decide.

How fields are mapped is in `mapping.ts`; origins and work notes are explained in
[DATABASE.md](../DATABASE.md#content-sources-and-import-identity).

## Publishing the approved questions

The approval covers exactly what was imported, so a question that was edited later is left to the editor. A question
is also skipped, with every reason listed, when its rights are not cleared, its picture, text, key or explanation is
missing, it repeats another question, or its topic, works or their authors are not published. The passages a
published question uses are published with it. The command can be run again at any time: it continues with whatever
has become ready.

## Where things are

| Part | File |
| --- | --- |
| Command line, private folder and database checks | `scripts/import-question-bank.ts` |
| Package format and checks | `src/features/content-import/package-schema.ts` |
| Mapping to our records | `src/features/content-import/mapping.ts` |
| What may be overwritten | `src/features/content-import/record-state.ts` |
| Writing | `src/features/content-import/server/import-package.ts` |
| Publishing | `src/features/content-import/server/publish-approved.ts` |

The script loads the application's code through Vite, because plain Node does not know the `@/` alias. That way the import follows
the same rules as the question form and the publish button.

Tests: `src/features/content-import/content-import.test.ts` and `tests/integration/content-import.test.ts`.
