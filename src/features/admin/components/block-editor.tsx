"use client";

import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { inputClassName } from "@/components/ui/input";
import { fieldMessages } from "../editorial-messages";
import { blockTypeLabels, emptyBlock, type EditableBlock, type EditableBlockType } from "../lesson-blocks";
import { TextAreaField, TextField } from "./form-fields";

export const blockLinkHint = "Връзка се пише така: [текст](/адрес) или [текст](https://…).";
const blockTypes = Object.keys(blockTypeLabels) as EditableBlockType[];

/** Edits structured content as an ordered list of blocks. Lessons and passages share it. */
export function BlockEditor({ idPrefix, blocks, fields, emptyText, onChange }: {
  idPrefix: string;
  blocks: readonly EditableBlock[];
  /** The server's messages for the whole form; block messages are found under `content.blocks`. */
  fields: Readonly<Record<string, readonly string[]>>;
  emptyText: string;
  onChange: (change: (current: EditableBlock[]) => EditableBlock[]) => void;
}) {
  // Saved blocks arrive with "saved-" keys; blocks added here get "new-" keys.
  const nextNewKey = useRef(0);

  function updateBlock(index: number, block: EditableBlock) {
    onChange((current) => current.map((existing, position) => position === index ? block : existing));
  }
  function moveBlock(index: number, offset: -1 | 1) {
    onChange((current) => {
      const target = index + offset;
      const moved = current[index];
      const other = current[target];
      if (!moved || !other) return current;
      const next = [...current];
      next[index] = other;
      next[target] = moved;
      return next;
    });
  }
  function removeBlock(index: number) {
    onChange((current) => current.filter((_, position) => position !== index));
  }
  function addBlock(type: EditableBlockType) {
    onChange((current) => [...current, emptyBlock(type, `new-${nextNewKey.current++}`)]);
  }

  return <>
    {blocks.length === 0 && <p className="rounded-lg bg-surface-soft p-4">{emptyText}</p>}
    <ol className="space-y-4">
      {blocks.map((block, index) => <li key={block.key} className="space-y-4 rounded-lg border border-hairline p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-label">{index + 1}. {blockTypeLabels[block.type]}</h3>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" aria-label={`Премести блок ${index + 1} нагоре`} disabled={index === 0} onClick={() => moveBlock(index, -1)}><ArrowUp aria-hidden="true" /></Button>
            <Button type="button" variant="secondary" aria-label={`Премести блок ${index + 1} надолу`} disabled={index === blocks.length - 1} onClick={() => moveBlock(index, 1)}><ArrowDown aria-hidden="true" /></Button>
            <Button type="button" variant="secondary" aria-label={`Премахни блок ${index + 1}`} onClick={() => removeBlock(index)}><Trash2 aria-hidden="true" /></Button>
          </div>
        </div>
        <BlockFields block={block} prefix={`${idPrefix}-block-${block.key}`} errors={fieldMessages(fields, `content.blocks.${index}`)} onChange={(next) => updateBlock(index, next)} />
      </li>)}
    </ol>
    <div role="group" aria-label="Добави блок" className="flex flex-wrap gap-2">
      {blockTypes.map((type) => <Button key={type} type="button" variant="secondary" onClick={() => addBlock(type)}>+ {blockTypeLabels[type]}</Button>)}
    </div>
  </>;
}

function BlockFields({ block, prefix, errors, onChange }: { block: EditableBlock; prefix: string; errors: string[]; onChange: (block: EditableBlock) => void }) {
  switch (block.type) {
    case "paragraph":
      return <TextAreaField id={`${prefix}-text`} label="Текст на абзаца" rows={5} errors={errors} value={block.text} onChange={(event) => onChange({ ...block, text: event.target.value })} />;
    case "heading":
      return <div className="grid gap-4 md:grid-cols-[10rem_1fr]">
        <div className="space-y-2"><label htmlFor={`${prefix}-level`} className="block text-label">Ниво</label>
          <select id={`${prefix}-level`} className={inputClassName} value={block.level} onChange={(event) => onChange({ ...block, level: event.target.value === "3" ? 3 : 2 })}>
            <option value="2">Раздел</option><option value="3">Подраздел</option>
          </select></div>
        <TextField id={`${prefix}-text`} label="Текст на заглавието" errors={errors} value={block.text} onChange={(event) => onChange({ ...block, text: event.target.value })} />
      </div>;
    case "list":
      return <div className="space-y-4">
        <label className="flex min-h-11 items-center gap-3 text-label"><input type="checkbox" className="size-5" checked={block.ordered} onChange={(event) => onChange({ ...block, ordered: event.target.checked })} />Номериран списък</label>
        <TextAreaField id={`${prefix}-items`} label="Елементи" hint="Всеки ред е отделен елемент." rows={5} errors={errors} value={block.itemsText} onChange={(event) => onChange({ ...block, itemsText: event.target.value })} />
      </div>;
    case "example":
      return <div className="space-y-4">
        <TextField id={`${prefix}-title`} label="Заглавие на примера" value={block.title} onChange={(event) => onChange({ ...block, title: event.target.value })} />
        <TextAreaField id={`${prefix}-text`} label="Текст на примера" rows={4} errors={errors} value={block.text} onChange={(event) => onChange({ ...block, text: event.target.value })} />
      </div>;
    case "quotation":
      return <div className="space-y-4">
        <TextAreaField id={`${prefix}-text`} label="Цитат" rows={4} value={block.text} onChange={(event) => onChange({ ...block, text: event.target.value })} />
        <TextField id={`${prefix}-attribution`} label="Източник" errors={errors} value={block.attribution} onChange={(event) => onChange({ ...block, attribution: event.target.value })} />
      </div>;
    case "table":
      return <div className="space-y-4">
        <TextField id={`${prefix}-caption`} label="Заглавие на таблицата" value={block.caption} onChange={(event) => onChange({ ...block, caption: event.target.value })} />
        <TextField id={`${prefix}-headers`} label="Колони" hint="Разделяй клетките с | например: Година | Събитие" value={block.headersText} onChange={(event) => onChange({ ...block, headersText: event.target.value })} />
        <TextAreaField id={`${prefix}-rows`} label="Редове" hint="Всеки ред на таблицата е на нов ред, а клетките са разделени с |. За знака | в клетка пиши \\|." rows={6} errors={errors} value={block.rowsText} onChange={(event) => onChange({ ...block, rowsText: event.target.value })} />
      </div>;
  }
}
