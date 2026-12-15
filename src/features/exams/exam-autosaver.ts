import type { ApiResult } from "@/features/attempts/attempt-client";
import type { AttemptQuestionView, AttemptView } from "@/features/attempts/attempt-view";
import type { Question, SubmittedAnswer } from "@/features/questions/types";
import {
  answerFromDraft, autosaveDelay, draftFromAnswer, parseUnsavedDrafts, unsavedDraftsKey, type SaveStatus,
} from "./exam-drafts";

export interface DraftEntry {
  /** What the control shows now. */
  readonly draft: string;
  /** The value the server last confirmed. */
  readonly saved: string;
  /** The server's revision of `saved`. A save names it, so an old request cannot overwrite newer text. */
  readonly revision: number;
  readonly status: SaveStatus;
  readonly savedAt: string | null;
  readonly error: string | null;
}

export type DraftEntries = Readonly<Record<string, DraftEntry>>;

export interface AutosaveApi {
  save(answer: SubmittedAnswer, expectedRevision: number): Promise<ApiResult<AttemptQuestionView>>;
  read(): Promise<ApiResult<AttemptView>>;
}

export interface AutosaveEnvironment {
  readonly storage: Pick<Storage, "getItem" | "setItem" | "removeItem"> | null;
  readonly setTimer: (callback: () => void, milliseconds: number) => unknown;
  readonly clearTimer: (timer: unknown) => void;
}

/**
 * Autosave for one active exam, independent of React so its rules can be tested directly.
 *
 * - Every answer is saved on its own: a choice at once, text after a short pause.
 * - Only one request per question is in flight. Changes made meanwhile are saved right after it.
 * - A reply is applied to the text that was sent. If the student typed more in the meantime, the answer
 *   stays "unsaved" and is saved again, so a slow reply never marks newer text as saved.
 * - A revision conflict (another tab saved first) takes the server's revision and saves this tab's text,
 *   which is the student's latest intent here; if the server already holds the same text, it is saved.
 * - A failure keeps the text, marks the answer as failed and can be retried.
 * - Unsaved text is mirrored to this tab's sessionStorage so an accidental refresh can restore it.
 */
export class ExamAutosaver {
  private entries: DraftEntries;
  private readonly questions: ReadonlyMap<string, Question>;
  private readonly timers = new Map<string, unknown>();
  private readonly inFlight = new Map<string, Promise<void>>();
  private readonly listeners = new Set<() => void>();
  /** How many answers came back from storage after a refresh. */
  readonly restoredCount: number;
  private onClosed: () => void = () => {};
  /** Once the server has closed the attempt, nothing more is sent. */
  private closed = false;

  constructor(
    private readonly attemptId: string,
    questions: readonly AttemptQuestionView[],
    private readonly api: AutosaveApi,
    private readonly environment: AutosaveEnvironment,
  ) {
    this.questions = new Map(questions.map((item) => [item.question.id, item.question]));
    const restored = parseUnsavedDrafts(this.readStorage());
    let restoredCount = 0;
    const entries: Record<string, DraftEntry> = {};
    for (const item of questions) {
      const saved = draftFromAnswer(item.answer);
      const draft = restored[item.question.id] ?? saved;
      if (draft !== saved) restoredCount++;
      entries[item.question.id] = {
        draft, saved, revision: item.revision, savedAt: item.savedAt, error: null,
        status: draft === saved ? "saved" : "unsaved",
      };
    }
    this.entries = entries;
    this.restoredCount = restoredCount;
  }

  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  readonly getSnapshot = (): DraftEntries => this.entries;

  readonly setDraft = (questionId: string, value: string) => {
    const entry = this.entries[questionId];
    const question = this.questions.get(questionId);
    if (!entry || !question) return;
    this.update(questionId, { draft: value, status: value === entry.saved ? "saved" : "unsaved", error: null });
    this.cancelTimer(questionId);
    this.timers.set(questionId, this.environment.setTimer(() => { void this.save(questionId); }, autosaveDelay(question)));
  };

  readonly save = (questionId: string): Promise<void> => {
    if (this.closed) return Promise.resolve();
    const running = this.inFlight.get(questionId);
    if (running) return running.then(() => this.save(questionId));
    this.cancelTimer(questionId);

    const entry = this.entries[questionId];
    const question = this.questions.get(questionId);
    if (!entry || !question) return Promise.resolve();
    if (entry.draft === entry.saved) {
      if (entry.status !== "saved") this.update(questionId, { status: "saved", error: null });
      return Promise.resolve();
    }

    const sent = entry.draft;
    this.update(questionId, { status: "saving", error: null });
    const operation = this.send(questionId, question, sent, entry.revision)
      .finally(() => { this.inFlight.delete(questionId); });
    this.inFlight.set(questionId, operation);
    return operation.then(() => {
      const after = this.entries[questionId];
      if (after && after.draft !== after.saved && after.status === "unsaved") return this.save(questionId);
    });
  };

  /** Saves everything still pending and reports whether every answer is now on the server. */
  readonly flushAll = async (): Promise<boolean> => {
    await Promise.all(Object.keys(this.entries).map((questionId) => this.save(questionId)));
    return Object.values(this.entries).every((entry) => entry.draft === entry.saved);
  };

  readonly retryFailed = () => {
    for (const [questionId, entry] of Object.entries(this.entries)) if (entry.status === "failed") void this.save(questionId);
  };

  /** Called when the server refuses changes because the attempt has finished (for example, time is up). */
  readonly setOnClosed = (callback: () => void) => { this.onClosed = callback; };

  /** Stops pending timers; unsaved text stays in storage for the next visit. */
  readonly dispose = () => {
    for (const questionId of [...this.timers.keys()]) this.cancelTimer(questionId);
  };

  private async send(questionId: string, question: Question, sent: string, revision: number) {
    let result = await this.api.save(answerFromDraft(question, sent), revision);
    if (!result.ok && result.code === "conflict") {
      const fresh = await this.api.read();
      if (fresh.ok && fresh.value.state !== "ACTIVE") {
        this.close(questionId);
        return;
      }
      const latest = fresh.ok ? fresh.value.questions.find((item) => item.question.id === questionId) : undefined;
      if (latest) {
        const serverValue = draftFromAnswer(latest.answer);
        this.update(questionId, { saved: serverValue, revision: latest.revision, savedAt: latest.savedAt });
        result = serverValue === sent ? { ok: true, value: latest } : await this.api.save(answerFromDraft(question, sent), latest.revision);
      }
    }
    if (result.ok) {
      const stillCurrent = this.entries[questionId]?.draft === sent;
      this.update(questionId, {
        saved: sent, revision: result.value.revision, savedAt: result.value.savedAt, error: null,
        status: stillCurrent ? "saved" : "unsaved",
      });
      return;
    }
    if (result.code === "closed") {
      this.close(questionId);
      return;
    }
    this.update(questionId, { status: "failed", error: result.message });
  }

  private close(questionId: string) {
    this.closed = true;
    for (const id of [...this.timers.keys()]) this.cancelTimer(id);
    this.update(questionId, { status: "unsaved" });
    this.onClosed();
  }

  private update(questionId: string, patch: Partial<DraftEntry>) {
    const current = this.entries[questionId];
    if (!current) return;
    this.entries = { ...this.entries, [questionId]: { ...current, ...patch } };
    this.writeStorage();
    for (const listener of this.listeners) listener();
  }

  private cancelTimer(questionId: string) {
    const timer = this.timers.get(questionId);
    if (timer !== undefined) this.environment.clearTimer(timer);
    this.timers.delete(questionId);
  }

  private readStorage(): string | null {
    try { return this.environment.storage?.getItem(unsavedDraftsKey(this.attemptId)) ?? null; } catch { return null; }
  }

  private writeStorage() {
    const unsaved = Object.fromEntries(Object.entries(this.entries)
      .filter(([, entry]) => entry.draft !== entry.saved)
      .map(([questionId, entry]) => [questionId, entry.draft]));
    try {
      if (Object.keys(unsaved).length === 0) this.environment.storage?.removeItem(unsavedDraftsKey(this.attemptId));
      else this.environment.storage?.setItem(unsavedDraftsKey(this.attemptId), JSON.stringify(unsaved));
    } catch {
      // Storage can be full or disabled: restoring after a refresh is a convenience, not a guarantee.
    }
  }
}
