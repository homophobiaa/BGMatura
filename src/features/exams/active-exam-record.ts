import { z } from "zod";

/**
 * The exam in progress in this browser, so the catalog can offer the way back to it. It holds only the
 * attempt id, its title and its deadline (no answers, no access token: the token stays in an HttpOnly
 * cookie). It is a hint, not access control: the attempt page still needs the cookie.
 */
const recordKey = "bgmatura:active-exam";

const recordSchema = z.object({ attemptId: z.uuid(), title: z.string(), deadline: z.string() });
export type ActiveExamRecord = z.infer<typeof recordSchema>;

function local(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function rememberActiveExam(record: ActiveExamRecord) {
  try { local()?.setItem(recordKey, JSON.stringify(record)); } catch { /* storage unavailable: no resume hint */ }
  notify();
}

export function forgetActiveExam(attemptId: string) {
  const current = readActiveExamRecord();
  if (current?.attemptId !== attemptId) return;
  try { local()?.removeItem(recordKey); } catch { /* nothing to clean */ }
  notify();
}

export function readActiveExamRecord(): ActiveExamRecord | null {
  const stored = local()?.getItem(recordKey) ?? null;
  if (!stored) return null;
  try {
    const parsed = recordSchema.safeParse(JSON.parse(stored));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** A record whose deadline has passed is not offered: the server has already finished that attempt. */
export function isResumable(record: ActiveExamRecord | null, now: number): record is ActiveExamRecord {
  return record !== null && Date.parse(record.deadline) > now;
}

const listeners = new Set<() => void>();
function notify() { for (const listener of listeners) listener(); }

/** For `useSyncExternalStore`: changes in this tab and in other tabs. */
export function subscribeToActiveExam(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function activeExamSnapshot(): string {
  return local()?.getItem(recordKey) ?? "";
}
