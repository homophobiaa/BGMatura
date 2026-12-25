"use client";

import { useRef, useState } from "react";
import { fieldMessages } from "../editorial-messages";
import { allowedAssessmentModes, buildQuestionDraft, defaultAssessmentMode, emptyProvenance, questionFieldKeys, type QuestionEditorState, type SubjectValue } from "../question-draft";
import { assessmentModeLabels, questionTypeLabels, questionTypes } from "../question-list-filters";
import { EditorFrame } from "./editor-frame";
import { SelectField, TextAreaField, TextField } from "./form-fields";
import { ImageField } from "./image-field";
import { ProvenanceFields, type ImportedFrom } from "./provenance-fields";
import { AcceptedAnswersEditor, MultipleChoiceEditor, WrittenGuidanceEditor } from "./question-answer-editors";
import { useEditorialEditor } from "./use-editorial-editor";

export type QuestionFormRecord = { id: string; status: "DRAFT" | "PUBLISHED"; updatedAt: string; state: QuestionEditorState;
  /** The supplied package an imported question came from; null for questions written here. */
  importedFrom: ImportedFrom | null;
};
type Choice = { id: string; title: string; status: "DRAFT" | "PUBLISHED" };
type TopicChoice = Choice & { subject: SubjectValue };

export const emptyQuestionState: QuestionEditorState = {
  subject: "BULGARIAN_LANGUAGE", type: "MULTIPLE_CHOICE", assessmentMode: "OBJECTIVE", prompt: "", maximumPoints: "1",
  explanation: "", acceptedAnswersText: "", caseSensitive: false, options: [], correctOptionKey: null, referenceGuidance: "", rubric: [],
  topicIds: [], workIds: [], passageIds: [], image: null,
  provenance: emptyProvenance,
};

function toggle(values: readonly string[], value: string, on: boolean) {
  return on ? [...values, value] : values.filter((existing) => existing !== value);
}

/**
 * The question editor. Shared fields live here; answer-specific controls are delegated
 * to one editor per question type, so each variant sends only its own fields.
 */
export function QuestionForm({ record, topics, works, passages }: { record?: QuestionFormRecord | undefined; topics: TopicChoice[]; works: Choice[]; passages: TopicChoice[] }) {
  const editor = useEditorialEditor("question", record ?? {});
  const [state, setState] = useState<QuestionEditorState>(record?.state ?? emptyQuestionState);
  const nextKey = useRef(0);
  const createKey = () => `new-${nextKey.current++}`;
  const errors = (field: string) => [...new Set((questionFieldKeys[field] ?? [field]).flatMap((key) => fieldMessages(editor.fields, key)))];
  const update = (changes: Partial<QuestionEditorState>) => { setState((current) => ({ ...current, ...changes })); editor.markDirty(); };
  const mode = defaultAssessmentMode(state.type, state.assessmentMode);
  const objective = mode === "OBJECTIVE";
  const subjectPassages = passages.filter((passage) => passage.subject === state.subject);
  const subjectTopics = topics.filter((topic) => topic.subject === state.subject);

  return <EditorFrame editor={editor} label="Данни за въпроса" onSubmit={() => { void editor.save(buildQuestionDraft(state)); }}>
    <div className="grid gap-4 md:grid-cols-2">
      <SelectField id="question-subject" label="Предмет" value={state.subject}
        onChange={(event) => update({ subject: event.target.value === "LITERATURE" ? "LITERATURE" : "BULGARIAN_LANGUAGE", topicIds: [], workIds: [], passageIds: [] })}>
        <option value="BULGARIAN_LANGUAGE">Български език</option>
        <option value="LITERATURE">Литература</option>
      </SelectField>
      <SelectField id="question-type" label="Вид въпрос" value={state.type} onChange={(event) => {
        const type = questionTypes.find((value) => value === event.target.value) ?? "MULTIPLE_CHOICE";
        update({ type, assessmentMode: defaultAssessmentMode(type, state.assessmentMode) });
      }}>
        {questionTypes.map((type) => <option key={type} value={type}>{questionTypeLabels[type]}</option>)}
      </SelectField>
    </div>
    <SelectField id="question-mode" label="Оценяване" value={mode} disabled={allowedAssessmentModes[state.type].length === 1}
      hint={objective ? "Системата проверява отговора и дава точки." : "Системата не дава точки. Ученикът сравнява отговора си с насоките."}
      onChange={(event) => update({ assessmentMode: allowedAssessmentModes[state.type].find((value) => value === event.target.value) ?? mode })}>
      {allowedAssessmentModes[state.type].map((value) => <option key={value} value={value}>{assessmentModeLabels[value]}</option>)}
    </SelectField>
    <TextAreaField id="question-prompt" label="Условие" rows={4} maxLength={20000} required value={state.prompt} errors={errors("prompt")}
      onChange={(event) => update({ prompt: event.target.value })} />

    <ImageField idPrefix="question-image" legend="Изображение към въпроса (по желание)" image={state.image} errors={errors("imageId")} onChange={(image) => update({ image })}
      altHint="Чете се на глас вместо изображението, още преди отговора, затова не бива да го издава. Авторът и източникът се показват след отговора." />

    {objective && <TextField id="question-points" label="Точки" inputMode="decimal" value={state.maximumPoints} errors={errors("maximumPoints")}
      hint="До два знака след десетичната запетая, например 1,5." onChange={(event) => update({ maximumPoints: event.target.value })} />}

    {state.type === "MULTIPLE_CHOICE" && <MultipleChoiceEditor options={state.options} correctOptionKey={state.correctOptionKey} errors={errors("options")}
      createKey={createKey} onChange={(options, correctOptionKey) => update({ options, correctOptionKey })} />}
    {state.type === "SHORT_RESPONSE" && objective && <AcceptedAnswersEditor value={state.acceptedAnswersText} caseSensitive={state.caseSensitive} errors={errors("acceptedAnswers")}
      onChange={(acceptedAnswersText) => update({ acceptedAnswersText })} onCaseSensitiveChange={(caseSensitive) => update({ caseSensitive })} />}
    {objective && <TextAreaField id="question-explanation" label="Обяснение" rows={4} maxLength={20000} value={state.explanation} errors={errors("explanation")}
      hint="Ученикът вижда обяснението след като отговори. Нужно е за публикуване." onChange={(event) => update({ explanation: event.target.value })} />}
    {!objective && <WrittenGuidanceEditor guidance={state.referenceGuidance} rubric={state.rubric} guidanceErrors={errors("referenceGuidance")} rubricErrors={errors("rubric")}
      createKey={createKey} onGuidanceChange={(referenceGuidance) => update({ referenceGuidance })} onRubricChange={(rubric) => update({ rubric })} />}

    <fieldset className="space-y-3">
      <legend className="text-label">Теми</legend>
      <p className="text-caption text-muted">Поне една тема е нужна за публикуване. Въпросът се появява в упражненията по избраните теми.</p>
      {subjectTopics.length === 0 && <p className="text-caption">Няма теми за този предмет.</p>}
      <div className="grid gap-1 md:grid-cols-2">{subjectTopics.map((topic) => <label key={topic.id} className="flex min-h-11 items-center gap-3">
        <input type="checkbox" className="size-5 accent-primary" checked={state.topicIds.includes(topic.id)} onChange={(event) => update({ topicIds: toggle(state.topicIds, topic.id, event.target.checked) })} />
        {topic.title}{topic.status === "DRAFT" ? " (чернова)" : ""}
      </label>)}</div>
      {errors("topicIds").map((message) => <p key={message} className="text-caption text-error">{message}</p>)}
    </fieldset>

    {state.subject === "LITERATURE" && <fieldset className="space-y-3">
      <legend className="text-label">Произведения (по желание)</legend>
      <div className="grid gap-1 md:grid-cols-2">{works.map((work) => <label key={work.id} className="flex min-h-11 items-center gap-3">
        <input type="checkbox" className="size-5 accent-primary" checked={state.workIds.includes(work.id)} onChange={(event) => update({ workIds: toggle(state.workIds, work.id, event.target.checked) })} />
        {work.title}{work.status === "DRAFT" ? " (чернова)" : ""}
      </label>)}</div>
      {errors("workIds").map((message) => <p key={message} className="text-caption text-error">{message}</p>)}
    </fieldset>}

    {subjectPassages.length > 0 && <fieldset className="space-y-3">
      <legend className="text-label">Текстове към въпроса (по желание)</legend>
      <p className="text-caption text-muted">Ученикът ги вижда до въпроса, в реда, в който ги отбележиш. За публикуване трябва да са публикувани.</p>
      <div className="grid gap-1 md:grid-cols-2">{subjectPassages.map((passage) => {
        const position = state.passageIds.indexOf(passage.id);
        return <label key={passage.id} className="flex min-h-11 items-center gap-3">
          <input type="checkbox" className="size-5 accent-primary" checked={position !== -1} onChange={(event) => update({ passageIds: toggle(state.passageIds, passage.id, event.target.checked) })} />
          {passage.title}{passage.status === "DRAFT" ? " (чернова)" : ""}{position !== -1 && state.passageIds.length > 1 ? ` · ${position + 1}` : ""}
        </label>;
      })}</div>
      {errors("passageIds").map((message) => <p key={message} className="text-caption text-error">{message}</p>)}
    </fieldset>}

    <ProvenanceFields kind="question" value={state.provenance} importedFrom={record?.importedFrom ?? null} errors={errors} onChange={(provenance) => update({ provenance })} />
  </EditorFrame>;
}

