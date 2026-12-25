"use client";

import { useState } from "react";
import type { LearningContent } from "@/features/learning/content";
import { fieldMessages, translateEditorialMessage } from "../editorial-messages";
import { blocksFromContent, contentFromBlocks, type EditableBlock } from "../lesson-blocks";
import { BlockEditor, blockLinkHint } from "./block-editor";
import { EditorFrame } from "./editor-frame";
import { SelectField, TextField } from "./form-fields";
import { SlugField } from "./slug-field";
import { useEditorialEditor } from "./use-editorial-editor";

export type LessonFormRecord = { id: string; title: string; slug: string; topicId: string; content: LearningContent; status: "DRAFT" | "PUBLISHED"; updatedAt: string };

export function LessonForm({ record, topics }: { record?: LessonFormRecord | undefined; topics: { id: string; title: string; status: "DRAFT" | "PUBLISHED" }[] }) {
  const editor = useEditorialEditor("lesson", record ?? {});
  const [title, setTitle] = useState(record?.title ?? "");
  const [slug, setSlug] = useState(record?.slug ?? "");
  const [topicId, setTopicId] = useState(record?.topicId ?? "");
  const [blocks, setBlocks] = useState<EditableBlock[]>(() => {
    let nextSavedKey = 0;
    return record ? blocksFromContent(record.content, () => `saved-${nextSavedKey++}`) : [];
  });
  const errors = (field: string) => fieldMessages(editor.fields, field);

  return <EditorFrame editor={editor} label="Данни за урока" onSubmit={() => {
    void editor.save({ title, slug, topicId, content: contentFromBlocks(blocks) });
  }}>
    <TextField id="lesson-title" label="Заглавие" value={title} maxLength={200} required errors={errors("title")} onChange={(event) => setTitle(event.target.value)} />
    <SlugField id="lesson-slug" value={slug} title={title} publicPathPrefix="/balgarski-ezik/" errors={errors("slug")} onChange={(value) => { setSlug(value); editor.markDirty(); }} />
    <SelectField id="lesson-topic" label="Тема по български език" value={topicId} required errors={errors("topicId")}
      hint={topics.length ? "За публикуване темата и родителските ѝ теми трябва да са публикувани." : "Първо създай тема по български език."}
      onChange={(event) => setTopicId(event.target.value)}>
      <option value="">Избери тема</option>
      {topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.title}{topic.status === "DRAFT" ? " (чернова)" : ""}</option>)}
    </SelectField>

    <section aria-labelledby="lesson-content-heading" className="space-y-4">
      <h2 id="lesson-content-heading" className="text-title">Съдържание</h2>
      <p className="text-caption text-muted">За публикуване са нужни поне един абзац с обяснение и един пример. {blockLinkHint}</p>
      {(editor.fields.content ?? []).map(translateEditorialMessage).map((message) =>
        <p key={message} className="text-caption text-error">{message}</p>)}
      <BlockEditor idPrefix="lesson" blocks={blocks} fields={editor.fields} emptyText="Урокът още няма съдържание. Добави първия блок отдолу."
        onChange={(change) => { setBlocks(change); editor.markDirty(); }} />
    </section>
  </EditorFrame>;
}
