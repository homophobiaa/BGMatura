import { describe, expect, it } from "vitest";

import type { ApiResult } from "@/features/attempts/attempt-client";
import type { AttemptQuestionView, AttemptView } from "@/features/attempts/attempt-view";
import type { SubmittedAnswer } from "@/features/questions/types";
import { ExamAutosaver, type AutosaveApi } from "./exam-autosaver";
import { unsavedDraftsKey } from "./exam-drafts";

const attemptId = "00000000-0000-4000-8000-0000000000aa";
const essayId = "00000000-0000-4000-8000-000000000001";
const choiceId = "00000000-0000-4000-8000-000000000002";
const optionId = "00000000-0000-4000-8000-000000000003";

function questionView(questionId: string, answer: SubmittedAnswer | null, revision: number): AttemptQuestionView {
  const question = questionId === choiceId
    ? { id: choiceId, type: "multiple-choice" as const, prompt: "?", options: [{ id: optionId, text: "а" }] }
    : { id: essayId, type: "extended-response" as const, prompt: "?" };
  return { question, passageIds: [], image: null, position: 0, answer, revision, savedAt: answer ? "2026-12-15T10:00:00.000Z" : null };
}

function essayAnswer(text: string): SubmittedAnswer {
  return { questionId: essayId, type: "extended-response", text };
}

function view(questions: AttemptQuestionView[], state: AttemptView["state"] = "ACTIVE"): AttemptView {
  return {
    id: attemptId, title: "Т", mode: "EXAM", state, startedAt: "", deadline: null, completedAt: null, serverNow: "",
    position: 0, configuration: null, passages: [], questions, result: null,
  };
}

/** A controllable server: each save waits until the test resolves it, so replies can arrive late. */
function fakeServer() {
  const pending: { answer: SubmittedAnswer; revision: number; resolve: (result: ApiResult<AttemptQuestionView>) => void }[] = [];
  let readResult: ApiResult<AttemptView> = { ok: false, code: "network", message: "offline", status: 0 };
  const api: AutosaveApi = {
    save: (answer, revision) => new Promise((resolve) => { pending.push({ answer, revision, resolve }); }),
    read: () => Promise.resolve(readResult),
  };
  return { api, pending, setRead: (result: ApiResult<AttemptView>) => { readResult = result; } };
}

function memoryStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
}

function manualTimers() {
  const callbacks = new Map<number, () => void>();
  let next = 0;
  return {
    setTimer: (callback: () => void) => { next++; callbacks.set(next, callback); return next; },
    clearTimer: (timer: unknown) => { callbacks.delete(timer as number); },
    runAll: () => { const all = [...callbacks.values()]; callbacks.clear(); for (const callback of all) callback(); },
  };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("ExamAutosaver", () => {
  it("never marks newer text as saved when an older save replies late, and saves the newer text next", async () => {
    const server = fakeServer();
    const timers = manualTimers();
    const saver = new ExamAutosaver(attemptId, [questionView(essayId, null, 0)], server.api, { storage: memoryStorage(), ...timers });

    saver.setDraft(essayId, "Първа версия");
    timers.runAll();
    expect(saver.getSnapshot()[essayId]?.status).toBe("saving");

    saver.setDraft(essayId, "Първа версия, допълнена");
    server.pending[0]?.resolve({ ok: true, value: questionView(essayId, essayAnswer("Първа версия"), 1) });
    await flush();

    // The late reply confirms only what it carried; the newer text is still unsaved and goes out next.
    expect(server.pending).toHaveLength(2);
    expect(server.pending[1]).toMatchObject({ answer: essayAnswer("Първа версия, допълнена"), revision: 1 });
    expect(saver.getSnapshot()[essayId]).toMatchObject({ saved: "Първа версия", draft: "Първа версия, допълнена" });

    server.pending[1]?.resolve({ ok: true, value: questionView(essayId, essayAnswer("Първа версия, допълнена"), 2) });
    await flush();
    expect(saver.getSnapshot()[essayId]).toMatchObject({ status: "saved", revision: 2 });
  });

  it("saves a choice at once", () => {
    const server = fakeServer();
    const timers = manualTimers();
    const saver = new ExamAutosaver(attemptId, [questionView(choiceId, null, 0)], server.api, { storage: memoryStorage(), ...timers });
    saver.setDraft(choiceId, optionId);
    timers.runAll();
    expect(server.pending[0]?.answer).toEqual({ questionId: choiceId, type: "multiple-choice", selectedOptionId: optionId });
  });

  it("keeps the text and offers a retry after a failure", async () => {
    const server = fakeServer();
    const timers = manualTimers();
    const saver = new ExamAutosaver(attemptId, [questionView(essayId, null, 0)], server.api, { storage: memoryStorage(), ...timers });
    saver.setDraft(essayId, "Текст");
    timers.runAll();
    server.pending[0]?.resolve({ ok: false, code: "network", message: "Няма връзка.", status: 0 });
    await flush();
    expect(saver.getSnapshot()[essayId]).toMatchObject({ status: "failed", draft: "Текст", error: "Няма връзка." });

    saver.retryFailed();
    expect(server.pending).toHaveLength(2);
    server.pending[1]?.resolve({ ok: true, value: questionView(essayId, essayAnswer("Текст"), 1) });
    await flush();
    expect(saver.getSnapshot()[essayId]?.status).toBe("saved");
  });

  it("after a conflict takes the server's revision and saves this tab's text", async () => {
    const server = fakeServer();
    const timers = manualTimers();
    const saver = new ExamAutosaver(attemptId, [questionView(essayId, null, 0)], server.api, { storage: memoryStorage(), ...timers });
    server.setRead({ ok: true, value: view([questionView(essayId, essayAnswer("от другия раздел"), 3)]) });
    saver.setDraft(essayId, "мой текст");
    timers.runAll();
    server.pending[0]?.resolve({ ok: false, code: "conflict", message: "", status: 409 });
    await flush();
    expect(server.pending[1]).toMatchObject({ answer: essayAnswer("мой текст"), revision: 3 });
  });

  it("reports a closed attempt instead of retrying", async () => {
    const server = fakeServer();
    const timers = manualTimers();
    const saver = new ExamAutosaver(attemptId, [questionView(essayId, null, 0)], server.api, { storage: memoryStorage(), ...timers });
    let closed = 0;
    saver.setOnClosed(() => { closed++; });
    saver.setDraft(essayId, "късно");
    timers.runAll();
    server.pending[0]?.resolve({ ok: false, code: "closed", message: "", status: 409 });
    await flush();
    expect(closed).toBe(1);
    expect(server.pending).toHaveLength(1);
  });

  it("restores unsaved text after a refresh, and forgets it once saved", async () => {
    const storage = memoryStorage({ [unsavedDraftsKey(attemptId)]: JSON.stringify({ [essayId]: "незапазено" }) });
    const server = fakeServer();
    const saver = new ExamAutosaver(attemptId, [questionView(essayId, essayAnswer("старо"), 1)], server.api, { storage, ...manualTimers() });
    expect(saver.restoredCount).toBe(1);
    expect(saver.getSnapshot()[essayId]).toMatchObject({ draft: "незапазено", saved: "старо", status: "unsaved" });

    const flushed = saver.flushAll();
    server.pending[0]?.resolve({ ok: true, value: questionView(essayId, essayAnswer("незапазено"), 2) });
    expect(await flushed).toBe(true);
    expect(storage.values.has(unsavedDraftsKey(attemptId))).toBe(false);
  });
});
