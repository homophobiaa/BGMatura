import type { ImportDecision } from "./record-state";

export type RecordKind = "topic" | "author" | "work" | "image" | "passage" | "question";

export interface ReportLine { kind: RecordKind; decision: ImportDecision; id: string }

/** What an import did, or would do. It names records only by id, so it never shows a question or an answer. */
export interface ImportReport {
  readonly records: ReportLine[];
  /** Things an editor should look at, as message -> ids. */
  readonly notes: Map<string, string[]>;
}

export function createReport(): ImportReport {
  return { records: [], notes: new Map() };
}

export function addNote(report: { notes: Map<string, string[]> }, message: string, id: string): void {
  const ids = report.notes.get(message) ?? [];
  if (!ids.includes(id)) ids.push(id);
  report.notes.set(message, ids);
}

const decisions: ImportDecision[] = ["new", "changed", "unchanged", "kept", "conflict"];
const kinds: RecordKind[] = ["topic", "author", "work", "image", "passage", "question"];

export function formatImportReport(report: ImportReport): string {
  const count = (kind: RecordKind, decision: ImportDecision) => report.records.filter((line) => line.kind === kind && line.decision === decision).length;
  const rows = [["", ...decisions], ...kinds.map((kind) => [`${kind}s`, ...decisions.map((decision) => String(count(kind, decision)))])];
  const table = rows.map((row) => row.map((cell, column) => (column === 0 ? cell.padEnd(10) : cell.padStart(10))).join("")).join("\n");
  const conflicts = report.records.filter(({ decision }) => decision === "conflict").map(({ kind, id }) => `${kind} ${id}`);
  const notes = new Map(report.notes);
  if (conflicts.length > 0) notes.set("The package has a newer version, but an editor changed, reviewed or published the record. Not overwritten", conflicts);
  return [table, formatNotes(notes)].filter(Boolean).join("\n\n");
}

export function formatNotes(notes: ReadonlyMap<string, readonly string[]>): string {
  return [...notes].map(([message, ids]) => `${message} (${ids.length}):\n  ${ids.join(", ")}`).join("\n\n");
}
