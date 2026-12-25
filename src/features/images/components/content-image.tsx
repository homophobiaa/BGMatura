"use client";

import { X, ZoomIn } from "lucide-react";
import Image from "next/image";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { imagePath, type QuestionImage } from "../image";

/** A picture at its fixed proportions, with an enlarged view that is wider than a phone and scrolls both ways. */
export function ContentImageFigure({ image }: { image: QuestionImage }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const source = { src: imagePath(image.id), width: image.width, height: image.height, unoptimized: true } as const;

  return <figure className="space-y-2">
    <Image {...source} alt={image.alt} loading="lazy" className="h-auto max-h-[28rem] w-auto max-w-full rounded-md border border-hairline bg-canvas" />
    <figcaption className="flex flex-wrap items-center gap-x-4 gap-y-1 text-caption text-muted">
      <button type="button" onClick={() => dialog.current?.showModal()} className="inline-flex min-h-11 items-center gap-2 text-label text-primary underline underline-offset-4">
        <ZoomIn aria-hidden="true" className="size-4" />Увеличи
      </button>
      {image.credit && <span className="[overflow-wrap:anywhere]">Изображение: {image.credit}{image.licence && ` · ${image.licence}`}</span>}
    </figcaption>
    <dialog ref={dialog} aria-label="Увеличено изображение" className="image-dialog m-auto max-h-[95dvh] max-w-[95vw] rounded-lg bg-canvas p-3 text-ink backdrop:bg-ink/60">
      <div className="flex justify-end pb-3">
        <Button type="button" variant="secondary" onClick={() => dialog.current?.close()}><X aria-hidden="true" />Затвори</Button>
      </div>
      <div role="region" aria-label="Изображение" tabIndex={0} className="max-h-[80dvh] overflow-auto">
        <Image {...source} alt={image.alt} loading="lazy" className="h-auto w-[200vw] max-w-none md:w-auto md:max-w-full" />
      </div>
    </dialog>
  </figure>;
}
