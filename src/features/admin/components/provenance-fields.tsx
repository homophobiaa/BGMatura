import type { ProvenanceState, ReviewStatusValue } from "../question-draft";
import { SelectField, TextAreaField, TextField } from "./form-fields";

export type ImportedFrom = { title: string; externalId: string; version: string };

const reviewStatuses = ["UNREVIEWED", "NEEDS_REVISION", "REVIEWED"] as const satisfies readonly ReviewStatusValue[];

/** The wording that differs between the two kinds of reviewed material. */
const wording = {
  question: {
    origins: { ORIGINAL: "Авторски въпрос", ADAPTED: "Адаптиран от източник", OFFICIAL: "Официален материал" },
    editorHint: "Кой е написал или адаптирал въпроса. Не се показва на учениците.",
    reviewHint: "Само прегледан въпрос може да се публикува. При преработка опиши в бележките какво да се промени.",
    reviewed: "Прегледах въпроса и потвърждавам, че е верен",
  },
  passage: {
    origins: { ORIGINAL: "Авторски текст", ADAPTED: "Адаптиран от източник", OFFICIAL: "Официален материал" },
    editorHint: "Кой е написал или подготвил текста. Не се показва на учениците.",
    reviewHint: "Само прегледан текст може да се публикува. При преработка опиши в бележките какво да се промени.",
    reviewed: "Прегледах текста и потвърждавам, че може да се публикува",
  },
} as const;

/** Origin, public credit and review state of a question or a passage. */
export function ProvenanceFields({ kind, value, importedFrom, errors, onChange }: {
  kind: keyof typeof wording;
  value: ProvenanceState;
  importedFrom: ImportedFrom | null;
  errors: (field: string) => string[];
  onChange: (value: ProvenanceState) => void;
}) {
  const text = wording[kind];
  const reviewLabels = { UNREVIEWED: "Още не е прегледан", NEEDS_REVISION: "Има нужда от преработка", REVIEWED: text.reviewed };
  const update = (changes: Partial<ProvenanceState>) => onChange({ ...value, ...changes });

  return <fieldset className="space-y-4 rounded-lg bg-surface-soft p-4">
    <legend className="text-label">Произход и преглед</legend>
    {importedFrom && <p className="text-caption text-muted">Внесен от „{importedFrom.title}“, номер {importedFrom.externalId}, версия {importedFrom.version}.</p>}
    <SelectField id={`${kind}-origin`} label="Произход" value={value.origin}
      onChange={(event) => update({ origin: event.target.value === "ADAPTED" ? "ADAPTED" : event.target.value === "OFFICIAL" ? "OFFICIAL" : "ORIGINAL" })}>
      {Object.entries(text.origins).map(([origin, label]) => <option key={origin} value={origin}>{label}</option>)}
    </SelectField>
    <TextField id={`${kind}-editor-name`} label="Редактор" value={value.editorName} hint={text.editorHint}
      onChange={(event) => update({ editorName: event.target.value })} />
    <TextField id={`${kind}-attribution`} label="Посочване на източника" value={value.attribution} hint="Показва се на учениците. Задължително за адаптирани и официални материали."
      onChange={(event) => update({ attribution: event.target.value })} />
    <TextField id={`${kind}-source`} label="Точен източник" value={value.sourceReference} hint="Документ, страница или адрес. Не се показва на учениците."
      onChange={(event) => update({ sourceReference: event.target.value })} />
    <TextAreaField id={`${kind}-review-notes`} label="Бележки от прегледа" rows={3} value={value.reviewNotes} errors={errors("reviewNotes")}
      onChange={(event) => update({ reviewNotes: event.target.value })} />
    <SelectField id={`${kind}-review-status`} label="Преглед" value={value.reviewStatus} hint={text.reviewHint}
      onChange={(event) => update({ reviewStatus: reviewStatuses.find((status) => status === event.target.value) ?? "UNREVIEWED" })}>
      {reviewStatuses.map((status) => <option key={status} value={status}>{reviewLabels[status]}</option>)}
    </SelectField>
    {errors("provenance").map((message) => <p key={message} className="text-caption text-error">{message}</p>)}
  </fieldset>;
}
