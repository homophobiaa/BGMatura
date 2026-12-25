"use client";

import { CircleCheck, ListChecks, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { fieldMessages, translateEditorialMessage } from "../editorial-messages";
import {
  applyBlueprintPoints, buildExamDraft, configurationLabel, emptyExamState, examClassifications, examTotals,
  formatPoints, suggestedPoints, type ExamConfigurationChoice, type ExamEditorState, type ExamFormRecord, type ExamQuestionSummary,
} from "../exam-draft";
import { classificationLabels } from "@/features/exams/exam-presentation";
import { brandName } from "@/lib/brand";
import { EditorFrame } from "./editor-frame";
import { ExamConfigurationSummary } from "./exam-configuration-summary";
import { ExamProblemList } from "./exam-problem-list";
import { ExamQuestionList } from "./exam-question-list";
import { ExamQuestionPicker } from "./exam-question-picker";
import { SelectField, TextAreaField, TextField } from "./form-fields";
import { useEditorialEditor } from "./use-editorial-editor";

const classificationHints = {
  ORIGINAL: `Матура, съставена от редакторите на ${brandName}.`,
  ADAPTED: "Матура по външен източник. Посочи източника по-долу.",
  OFFICIAL: "Официален минал вариант. Изисква проверено разпределение и официални въпроси.",
} as const;

function Readiness({ record, dirty }: { record: ExamFormRecord; dirty: boolean }) {
  const ready = Object.keys(record.readiness).length === 0;
  return <div className="space-y-2 rounded-md bg-canvas p-4">
    {ready
      ? <p className="flex items-start gap-2 text-label text-success"><CircleCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0" />Запазената версия е готова за публикуване.</p>
      : <>
        <p className="flex items-start gap-2 text-label text-warning"><TriangleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />Преди публикуване довърши:</p>
        <ExamProblemList problems={record.readiness} />
      </>}
    {dirty && <p className="text-caption text-muted">Проверката е за последно запазената версия.</p>}
  </div>;
}

/**
 * The curated exam editor: public details, the configuration, and the ordered question
 * links with their allocations. The bank picker sits beside the form. Saving and
 * publishing go through `POST /api/admin/exams`, which validates everything again.
 */
export function ExamForm({ record, configurations, topics }: {
  record?: ExamFormRecord | undefined;
  configurations: ExamConfigurationChoice[];
  topics: { id: string; title: string }[];
}) {
  const editor = useEditorialEditor("exam", record ?? {});
  const [state, setState] = useState<ExamEditorState>(record?.state ?? emptyExamState(configurations[0]?.id ?? ""));
  const [announcement, setAnnouncement] = useState("");
  const update = (changes: Partial<ExamEditorState>) => { setState((current) => ({ ...current, ...changes })); editor.markDirty(); };
  const errors = (field: string) => fieldMessages(editor.fields, field);
  const configuration = configurations.find((choice) => choice.id === state.configurationId);
  const slots = configuration?.slots ?? [];
  const totals = examTotals(state.questions);
  const locked = editor.status === "PUBLISHED" || editor.busy;
  const selectedIds = new Set(state.questions.map(({ question }) => question.id));

  function addQuestion(question: ExamQuestionSummary) {
    if (selectedIds.has(question.id)) return;
    const points = suggestedPoints(question, slots[state.questions.length]);
    update({ questions: [...state.questions, { question, points }] });
    setAnnouncement(`Въпросът е добавен като въпрос ${state.questions.length + 1}.`);
  }

  const picker = <ExamQuestionPicker topics={topics} selectedIds={selectedIds} disabled={locked} onAdd={addQuestion} />;

  return <EditorFrame editor={editor} label="Данни за пробната матура" aside={picker}
    publicationDetails={record ? <Readiness record={record} dirty={editor.dirty} /> : undefined}
    onSubmit={() => { void editor.save(buildExamDraft(state)); }}>
    <p className="sr-only" aria-live="polite">{announcement}</p>

    <fieldset className="space-y-4">
      <legend className="mb-1 font-serif text-display-md text-ink">Публична информация</legend>
      <p className="text-caption text-muted">Учениците виждат тези полета, когато матурата е публикувана.</p>
      <TextField id="exam-title" label="Заглавие" maxLength={200} required value={state.title} errors={errors("title")}
        onChange={(event) => update({ title: event.target.value })} />
      <TextAreaField id="exam-description" label="Описание" rows={4} maxLength={4000} value={state.description} errors={errors("description")}
        hint="Кратко какво включва матурата и за кого е. Нужно е за публикуване." onChange={(event) => update({ description: event.target.value })} />
      <div className="grid gap-4 md:grid-cols-2">
        <SelectField id="exam-classification" label="Вид" value={state.classification} errors={errors("classification")}
          hint={classificationHints[state.classification]}
          onChange={(event) => update({ classification: examClassifications.find((value) => value === event.target.value) ?? "ORIGINAL" })}>
          {examClassifications.map((value) => <option key={value} value={value}>{classificationLabels[value].label}</option>)}
        </SelectField>
        <TextField id="exam-attribution" label="Посочване на източника" maxLength={1000} value={state.attribution} errors={errors("attribution")}
          hint={state.classification === "ORIGINAL" ? "По желание за авторска матура." : "Задължително. Показва се на учениците."}
          onChange={(event) => update({ attribution: event.target.value })} />
      </div>
    </fieldset>

    <fieldset className="space-y-4">
      <legend className="mb-1 font-serif text-display-md text-ink">Конфигурация</legend>
      <SelectField id="exam-configuration" label="Година, сесия и версия" value={state.configurationId} errors={errors("configurationId")}
        hint="Разпределението определя броя, вида и точките на въпросите и времето за работа."
        onChange={(event) => update({ configurationId: event.target.value })}>
        {configurations.map((choice) => <option key={choice.id} value={choice.id}>
          {configurationLabel(choice)}{choice.verification === "UNVERIFIED" ? " (непроверена)" : ""}
        </option>)}
      </SelectField>
      {configuration && <ExamConfigurationSummary configuration={configuration} />}
    </fieldset>

    <fieldset className="space-y-4">
      <legend className="mb-1 font-serif text-display-md text-ink">Въпроси и точки</legend>
      <div className="grid gap-3 sm:grid-cols-3" aria-label="Обобщение на точките" role="group">
        <div className="rounded-md bg-surface-soft p-3">
          <p className="text-caption text-muted">Позиции</p>
          <p className="text-title tabular-nums text-ink">{state.questions.length} от {slots.length}</p>
        </div>
        <div className="rounded-md bg-surface-soft p-3">
          <p className="text-caption text-muted">Автоматична проверка</p>
          <p className="text-title tabular-nums text-ink">{formatPoints(totals.objectivePoints)} т.</p>
          <p className="text-caption text-muted">{totals.objectiveCount} въпроса</p>
        </div>
        <div className="rounded-md bg-surface-soft p-3">
          <p className="text-caption text-muted">Писмени отговори</p>
          <p className="text-title tabular-nums text-ink">{totals.writtenCount}</p>
          <p className="text-caption text-muted">Без автоматичен резултат{totals.writtenCount > 0 ? ` · ${formatPoints(totals.writtenAllocatedPoints)} т. по разпределение` : ""}</p>
        </div>
      </div>
      {(editor.fields.questions ?? []).map((message) => <p key={message} className="text-caption text-error">{translateEditorialMessage(message)}</p>)}
      {slots.length > 0 && state.questions.length > 0 && <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="secondary" disabled={locked}
          onClick={() => { update({ questions: applyBlueprintPoints(state.questions, slots) }); setAnnouncement("Точките са попълнени от разпределението."); }}>
          <ListChecks aria-hidden="true" />Попълни точките от разпределението
        </Button>
        <span className="text-caption text-muted">Публикуването изисква точките да съвпадат с разпределението.</span>
      </div>}
      <ExamQuestionList entries={state.questions} slots={slots} disabled={locked}
        errorsFor={(index) => errors(`questions.${index}`)}
        onChange={(questions, message) => { update({ questions }); if (message) setAnnouncement(message); }} />
    </fieldset>
  </EditorFrame>;
}
