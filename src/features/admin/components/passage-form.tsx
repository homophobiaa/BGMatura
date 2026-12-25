"use client";

import { useState } from "react";
import type { ContentImage } from "@/features/images/image";
import type { LearningContent } from "@/features/learning/content";
import { fieldMessages, translateEditorialMessage } from "../editorial-messages";
import { blocksFromContent, contentFromBlocks, type EditableBlock } from "../lesson-blocks";
import { buildProvenance, emptyProvenance, type ProvenanceState, type SubjectValue } from "../question-draft";
import { BlockEditor, blockLinkHint } from "./block-editor";
import { EditorFrame } from "./editor-frame";
import { SelectField, TextField } from "./form-fields";
import { ImageField } from "./image-field";
import { ProvenanceFields, type ImportedFrom } from "./provenance-fields";
import { useEditorialEditor } from "./use-editorial-editor";

export type PassageFormRecord = {
  id: string; status: "DRAFT" | "PUBLISHED"; updatedAt: string; title: string; subject: SubjectValue;
  content: LearningContent; image: ContentImage | null; provenance: ProvenanceState; importedFrom: ImportedFrom | null;
};

/** Editor of a reading text or table that questions refer to. */
export function PassageForm({ record }: { record?: PassageFormRecord | undefined }) {
  const editor = useEditorialEditor("passage", record ?? {});
  const [title, setTitle] = useState(record?.title ?? "");
  const [subject, setSubject] = useState<SubjectValue>(record?.subject ?? "BULGARIAN_LANGUAGE");
  const [image, setImage] = useState(record?.image ?? null);
  const [provenance, setProvenance] = useState(record?.provenance ?? emptyProvenance);
  const [blocks, setBlocks] = useState<EditableBlock[]>(() => {
    let nextSavedKey = 0;
    return record ? blocksFromContent(record.content, () => `saved-${nextSavedKey++}`) : [];
  });
  const errors = (field: string) => fieldMessages(editor.fields, field);

  return <EditorFrame editor={editor} label="Данни за текста" onSubmit={() => {
    void editor.save({ title, subject, content: contentFromBlocks(blocks), imageId: image?.id ?? null, provenance: buildProvenance(provenance) });
  }}>
    <TextField id="passage-title" label="Заглавие" value={title} maxLength={200} required errors={errors("title")} hint="Показва се на учениците над текста."
      onChange={(event) => setTitle(event.target.value)} />
    <SelectField id="passage-subject" label="Предмет" value={subject} errors={errors("subject")} hint="Текстът се свързва само с въпроси от същия предмет."
      onChange={(event) => setSubject(event.target.value === "LITERATURE" ? "LITERATURE" : "BULGARIAN_LANGUAGE")}>
      <option value="BULGARIAN_LANGUAGE">Български език</option>
      <option value="LITERATURE">Литература</option>
    </SelectField>
    <ImageField idPrefix="passage-image" legend="Изображение към текста (по желание)" image={image} errors={errors("imageId")} onChange={(value) => { setImage(value); editor.markDirty(); }}
      altHint="Чете се на глас вместо изображението. За диаграма кажи накратко какво показва и добави данните ѝ като таблица в съдържанието." />
    <section aria-labelledby="passage-content-heading" className="space-y-4">
      <h2 id="passage-content-heading" className="text-title">Съдържание</h2>
      <p className="text-caption text-muted">Ученикът вижда текста, преди да отговори, затова в него не бива да има верни отговори. {blockLinkHint}</p>
      {(editor.fields.content ?? []).map(translateEditorialMessage).map((message) => <p key={message} className="text-caption text-error">{message}</p>)}
      <BlockEditor readingText idPrefix="passage" blocks={blocks} fields={editor.fields} emptyText="Текстът още няма съдържание. Добави първия блок отдолу."
        onChange={(change) => { setBlocks(change); editor.markDirty(); }} />
    </section>
    <ProvenanceFields kind="passage" value={provenance} importedFrom={record?.importedFrom ?? null} errors={errors}
      onChange={(value) => { setProvenance(value); editor.markDirty(); }} />
  </EditorFrame>;
}
