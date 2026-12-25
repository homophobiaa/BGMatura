"use client";

import { ImageUp } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { inputClassName } from "@/components/ui/input";
import { ContentImageFigure } from "@/features/images/components/content-image";
import { imageUploadLimits, type ContentImage } from "@/features/images/image";
import { fieldMessages } from "../editorial-messages";
import { uploadContentImage } from "./editorial-request";
import { TextField } from "./form-fields";

const emptyDescription = { alt: "", credit: "", licence: "", sourceNote: "" };

/**
 * Uploads a picture and hands the stored one to the form around it. The picture is linked only when that
 * form is saved. A stored picture never changes, so replacing it or its description is a new upload.
 */
export function ImageField({ idPrefix, legend, altHint, image, errors, onChange }: {
  idPrefix: string; legend: string; altHint: string; image: ContentImage | null; errors: readonly string[]; onChange: (image: ContentImage | null) => void;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [description, setDescription] = useState(emptyDescription);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<{ message: string; fields: Record<string, string[]> } | null>(null);
  const uploadErrors = (field: string) => fieldMessages(failure?.fields ?? {}, field);
  const update = (changes: Partial<typeof emptyDescription>) => setDescription((current) => ({ ...current, ...changes }));

  async function upload() {
    const file = fileInput.current?.files?.[0];
    if (!file) { setFailure({ message: "Избери файл.", fields: {} }); return; }
    if (file.size > imageUploadLimits.fileBytes) { setFailure({ message: "Изображението е над 4 MB.", fields: {} }); return; }
    const form = new FormData();
    form.set("file", file);
    for (const [name, value] of Object.entries(description)) form.set(name, value);
    setBusy(true);
    const result = await uploadContentImage(form);
    setBusy(false);
    if (!result.ok) { setFailure(result); return; }
    setFailure(null);
    setDescription(emptyDescription);
    onChange(result.record);
  }

  return <fieldset className="space-y-4 rounded-lg border border-hairline p-4">
    <legend className="px-1 text-label">{legend}</legend>
    {errors.map((message) => <p key={message} className="text-caption text-error">{message}</p>)}
    {image ? <>
      <ContentImageFigure image={image} />
      <p className="text-caption"><span className="text-muted">Описание: </span>{image.alt}</p>
      <Button type="button" variant="secondary" onClick={() => onChange(null)}>Премахни изображението</Button>
    </> : <>
      <div className="space-y-2">
        <label htmlFor={`${idPrefix}-file`} className="block text-label">Файл</label>
        <p id={`${idPrefix}-file-hint`} className="text-caption text-muted">PNG, JPEG или WebP до 4 MB. Качвай само изображения, които имаме право да публикуваме.</p>
        <input ref={fileInput} id={`${idPrefix}-file`} type="file" accept={imageUploadLimits.accept} aria-describedby={`${idPrefix}-file-hint`} className={`${inputClassName} py-2`} />
        {uploadErrors("file").map((message) => <p key={message} className="text-caption text-error">{message}</p>)}
      </div>
      <TextField id={`${idPrefix}-alt`} label="Описание на изображението" hint={altHint} maxLength={500} value={description.alt} errors={uploadErrors("alt")} onChange={(event) => update({ alt: event.target.value })} />
      <TextField id={`${idPrefix}-credit`} label="Автор и източник на изображението" maxLength={500} value={description.credit} errors={uploadErrors("credit")} onChange={(event) => update({ credit: event.target.value })} />
      <TextField id={`${idPrefix}-licence`} label="Лиценз" hint="Например: обществено достояние, CC BY 4.0, с разрешение на автора." maxLength={500} value={description.licence} errors={uploadErrors("licence")} onChange={(event) => update({ licence: event.target.value })} />
      <TextField id={`${idPrefix}-source-note`} label="Бележка за правата" hint="Откъде знаем, че можем да го използваме. Не се показва на учениците." maxLength={2000} value={description.sourceNote} onChange={(event) => update({ sourceNote: event.target.value })} />
      {failure && <p role="alert" className="text-caption text-error">{failure.message}</p>}
      <Button type="button" variant="secondary" busy={busy} onClick={() => { void upload(); }}><ImageUp aria-hidden="true" />Качи изображението</Button>
    </>}
  </fieldset>;
}
