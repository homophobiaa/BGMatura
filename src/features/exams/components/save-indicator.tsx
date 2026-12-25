import { CircleAlert, CircleCheck, CloudUpload, LoaderCircle } from "lucide-react";

import type { SaveStatus } from "../exam-drafts";

const timeFormat = new Intl.DateTimeFormat("bg-BG", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Sofia" });

const overall = {
  saved: { Icon: CircleCheck, text: "Всички отговори са запазени", className: "text-success" },
  unsaved: { Icon: CloudUpload, text: "Има незапазени промени", className: "text-muted" },
  saving: { Icon: LoaderCircle, text: "Запазване…", className: "text-muted" },
  failed: { Icon: CircleAlert, text: "Отговор не е запазен", className: "text-error" },
} as const;

/** The whole exam's save state, next to the timer. Always icon plus words, never colour alone. */
export function OverallSaveIndicator({ status }: { status: SaveStatus }) {
  const { Icon, text, className } = overall[status];
  return (
    <p role="status" className={`flex items-center gap-2 text-label ${className}`}>
      <Icon aria-hidden="true" className={`size-4 shrink-0 ${status === "saving" ? "animate-spin motion-reduce:animate-none" : ""}`} />
      {/* On a phone only trouble needs words; the icon and the line under the answer say the rest. */}
      <span className={status === "failed" ? undefined : "max-sm:sr-only"}>{text}</span>
    </p>
  );
}

/** The current answer's save state under its control. A failure offers to try again and keeps the text. */
export function AnswerSaveState({ status, savedAt, error, onRetry }: {
  status: SaveStatus; savedAt: string | null; error: string | null; onRetry: () => void;
}) {
  if (status === "failed") {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-3 rounded-md bg-surface-soft px-3 py-2 text-error">
        <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
        <span>{error ?? "Отговорът не е запазен."} Текстът ти остава тук.</span>
        <button type="button" onClick={onRetry} className="inline-flex min-h-11 items-center text-label text-primary underline underline-offset-4">Опитай пак</button>
      </div>
    );
  }
  const text = status === "saving" ? "Запазване…"
    : status === "unsaved" ? "Незапазени промени. Запазват се автоматично."
    : savedAt ? `Запазено в ${timeFormat.format(new Date(savedAt))}` : "Без отговор";
  return <p className="text-caption text-muted">{text}</p>;
}
