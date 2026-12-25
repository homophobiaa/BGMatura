import { createHash } from "node:crypto";

/**
 * Compares records by content. Object keys are sorted, because PostgreSQL does not keep the order of keys in
 * JSON, and absent values count as null.
 */
export function fingerprint(state: unknown): string {
  return createHash("sha256").update(JSON.stringify(ordered(state))).digest("hex");
}

function ordered(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(ordered);
  if (typeof value !== "object" || value === null) return value ?? null;
  return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined)
    .sort(([first], [second]) => (first < second ? -1 : 1)).map(([key, item]) => [key, ordered(item)]));
}

export type ImportDecision = "new" | "unchanged" | "changed" | "kept" | "conflict";

export interface StoredState {
  state: unknown;
  /** What the last import wrote, or null when it only linked a record that already existed. */
  importedHash: string | null;
  sourceVersion: string;
  published: boolean;
}

/**
 * Decides what an import may do with one record. Only a draft that is exactly as the last import left it is
 * overwritten. A record an editor changed, reviewed or published is kept, and it is a conflict when the package
 * has a newer version of it.
 */
export function decideImport(desired: { state: unknown; version: string }, stored: StoredState | undefined): ImportDecision {
  if (!stored) return "new";
  const current = fingerprint(stored.state);
  const untouched = !stored.published && current === stored.importedHash;
  if (current === fingerprint(desired.state) && (stored.sourceVersion === desired.version || !untouched)) return "unchanged";
  if (untouched) return "changed";
  return stored.sourceVersion === desired.version ? "kept" : "conflict";
}
