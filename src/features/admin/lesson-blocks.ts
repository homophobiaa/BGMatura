import type { LearningContent } from "@/features/learning/content";
import { inlinesToText, textToInlines } from "./inline-text";

/**
 * The lesson and passage forms edit blocks as plain text fields. These helpers convert between
 * that editing shape and the stored learning content format. The server validates
 * the result; the form only shapes it.
 */
export type EditableBlock =
  | { key: string; type: "paragraph"; text: string }
  | { key: string; type: "heading"; level: 2 | 3; text: string }
  | { key: string; type: "list"; ordered: boolean; itemsText: string }
  | { key: string; type: "example"; title: string; text: string }
  | { key: string; type: "quotation"; text: string; attribution: string }
  | { key: string; type: "table"; caption: string; headersText: string; rowsText: string }
  | { key: string; type: "rule"; title: string; casesText: string }
  | { key: string; type: "comparison"; title: string; pairsText: string }
  | { key: string; type: "choice"; question: string; optionsText: string; correct: number; explanation: string };

export type EditableBlockType = EditableBlock["type"];

export const blockTypeLabels: Record<EditableBlockType, string> = {
  paragraph: "Абзац",
  heading: "Заглавие",
  list: "Списък",
  example: "Пример",
  quotation: "Цитат",
  table: "Таблица",
  rule: "Правило",
  comparison: "Грешно и правилно",
  choice: "Упражнение",
};

export function emptyBlock(type: EditableBlockType, key: string): EditableBlock {
  switch (type) {
    case "paragraph": return { key, type, text: "" };
    case "heading": return { key, type, level: 2, text: "" };
    case "list": return { key, type, ordered: false, itemsText: "" };
    case "example": return { key, type, title: "", text: "" };
    case "quotation": return { key, type, text: "", attribution: "" };
    case "table": return { key, type, caption: "", headersText: "", rowsText: "" };
    case "rule": return { key, type, title: "", casesText: "" };
    case "comparison": return { key, type, title: "", pairsText: "" };
    case "choice": return { key, type, question: "", optionsText: "", correct: 0, explanation: "" };
  }
}

/** Cells are separated by "|". A "|" or "\\" inside a cell is written with a "\\" before it. */
export function tableRowToText(cells: readonly string[]): string {
  return cells.map((cell) => cell.replace(/[\\|]/g, "\\$&")).join(" | ");
}

export function tableRowFromText(line: string): string[] {
  const cells = [""];
  for (const [part] of line.matchAll(/\\[\\|]|[^]/g)) {
    if (part === "|") cells.push("");
    else cells[cells.length - 1] += part.length === 2 && part.startsWith("\\") ? part.slice(1) : part;
  }
  return cells.map((cell) => cell.trim());
}

/** Lines of up to three parts. The last part may be left out, and keeps any further separators. */
function threePartLines(text: string): [string, string, string][] {
  return listItemsFromText(text).map((line) => {
    const [first = "", second = "", ...rest] = tableRowFromText(line);
    return [first, second, rest.join(" | ")];
  });
}

export function blocksFromContent(content: LearningContent, createKey: () => string): EditableBlock[] {
  return content.blocks.map((block): EditableBlock => {
    const key = createKey();
    switch (block.type) {
      case "paragraph": return { key, type: "paragraph", text: inlinesToText(block.content) };
      case "heading": return { key, type: "heading", level: block.level, text: block.text };
      case "list": return { key, type: "list", ordered: block.ordered, itemsText: block.items.map(inlinesToText).join("\n") };
      case "example": return { key, type: "example", title: block.title, text: inlinesToText(block.content) };
      case "quotation": return { key, type: "quotation", text: inlinesToText(block.content), attribution: block.attribution };
      case "table": return { key, type: "table", caption: block.caption, headersText: tableRowToText(block.headers), rowsText: block.rows.map(tableRowToText).join("\n") };
      case "rule": return { key, type: "rule", title: block.title, casesText: block.cases.map(({ when, write, example }) => tableRowToText([when, write, example])).join("\n") };
      case "comparison": return { key, type: "comparison", title: block.title, pairsText: block.pairs.map(({ wrong, right, why }) => tableRowToText([wrong, right, why])).join("\n") };
      case "choice": return { key, type: "choice", question: block.question, optionsText: block.options.join("\n"), correct: block.correct, explanation: block.explanation };
    }
  });
}

/** Each non-empty line of a list field is one list item. */
export function listItemsFromText(itemsText: string): string[] {
  return itemsText.split("\n").map((line) => line.trim()).filter(Boolean);
}

export function contentFromBlocks(blocks: readonly EditableBlock[]): LearningContent {
  return {
    version: 1,
    blocks: blocks.map((block): LearningContent["blocks"][number] => {
      switch (block.type) {
        case "paragraph": return { type: "paragraph", content: textToInlines(block.text) };
        case "heading": return { type: "heading", level: block.level, text: block.text };
        case "list": return { type: "list", ordered: block.ordered, items: listItemsFromText(block.itemsText).map(textToInlines) };
        case "example": return { type: "example", title: block.title, content: textToInlines(block.text) };
        case "quotation": return { type: "quotation", content: textToInlines(block.text), attribution: block.attribution };
        case "table": return { type: "table", caption: block.caption, headers: tableRowFromText(block.headersText), rows: block.rowsText.split("\n").filter((line) => line.trim()).map(tableRowFromText) };
        case "rule": return { type: "rule", title: block.title, cases: threePartLines(block.casesText).map(([when, write, example]) => ({ when, write, example })) };
        case "comparison": return { type: "comparison", title: block.title, pairs: threePartLines(block.pairsText).map(([wrong, right, why]) => ({ wrong, right, why })) };
        case "choice": return { type: "choice", question: block.question, options: listItemsFromText(block.optionsText), correct: block.correct, explanation: block.explanation };
      }
    }),
  };
}
