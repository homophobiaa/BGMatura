"use client";

import { useState } from "react";
import { yearFromInput } from "@/features/literature/years";
import { fieldMessages } from "../editorial-messages";
import { EditorFrame } from "./editor-frame";
import { TextAreaField, TextField } from "./form-fields";
import { SlugField } from "./slug-field";
import { useEditorialEditor } from "./use-editorial-editor";

export type AuthorFormRecord = {
  id: string; name: string; slug: string; context: string | null; birthYear: number | null; deathYear: number | null;
  status: "DRAFT" | "PUBLISHED"; updatedAt: string;
};

const yearHint = "Само проверена година. Остави празно, ако не е сигурна: авторът просто няма да е на хронологията.";

export function AuthorForm({ record }: { record?: AuthorFormRecord | undefined }) {
  const editor = useEditorialEditor("author", record ?? {});
  const [name, setName] = useState(record?.name ?? "");
  const [slug, setSlug] = useState(record?.slug ?? "");
  const [context, setContext] = useState(record?.context ?? "");
  const [birthYear, setBirthYear] = useState(record?.birthYear?.toString() ?? "");
  const [deathYear, setDeathYear] = useState(record?.deathYear?.toString() ?? "");
  const errors = (field: string) => fieldMessages(editor.fields, field);

  return <EditorFrame editor={editor} label="Данни за автора" onSubmit={() => {
    void editor.save({ name, slug, context: context.trim() ? context : null, birthYear: yearFromInput(birthYear), deathYear: yearFromInput(deathYear) });
  }}>
    <TextField id="author-name" label="Име" value={name} maxLength={200} required errors={errors("name")} onChange={(event) => setName(event.target.value)} />
    <SlugField id="author-slug" value={slug} title={name} publicPathPrefix="/avtori/" errors={errors("slug")} onChange={(value) => { setSlug(value); editor.markDirty(); }} />
    <TextAreaField id="author-context" label="Контекст" rows={10} maxLength={20000} errors={errors("context")}
      hint="Кратък контекст за епохата и творчеството. Нужен е за публикуване. Празен ред започва нов абзац."
      value={context} onChange={(event) => setContext(event.target.value)} />
    <div className="grid gap-4 sm:grid-cols-2">
      <TextField id="author-birth-year" label="Година на раждане" inputMode="numeric" pattern="[0-9]*" maxLength={4} hint={yearHint}
        errors={errors("birthYear")} value={birthYear} onChange={(event) => setBirthYear(event.target.value)} />
      <TextField id="author-death-year" label="Година на смъртта" inputMode="numeric" pattern="[0-9]*" maxLength={4}
        hint="Празно, ако авторът е жив или годината не е проверена." errors={errors("deathYear")} value={deathYear} onChange={(event) => setDeathYear(event.target.value)} />
    </div>
  </EditorFrame>;
}
