"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

import { readAttempt, saveAttemptAnswer } from "@/features/attempts/attempt-client";
import type { AttemptQuestionView } from "@/features/attempts/attempt-view";
import { ExamAutosaver } from "../exam-autosaver";

function sessionStore() {
  try { return window.sessionStorage; } catch { return null; }
}

/** Connects an `ExamAutosaver` to React: one per mounted exam, with retries when the network returns. */
export function useExamAutosave({ attemptId, questions, onClosed }: {
  attemptId: string;
  questions: readonly AttemptQuestionView[];
  onClosed: () => void;
}) {
  const [saver] = useState(() => new ExamAutosaver(attemptId, questions, {
    save: (answer, expectedRevision) => saveAttemptAnswer(attemptId, answer, expectedRevision),
    read: () => readAttempt(attemptId),
  }, { storage: sessionStore(), setTimer: (callback, milliseconds) => setTimeout(callback, milliseconds), clearTimer: (timer) => clearTimeout(timer as ReturnType<typeof setTimeout>) }));
  const entries = useSyncExternalStore(saver.subscribe, saver.getSnapshot, saver.getSnapshot);

  useEffect(() => { saver.setOnClosed(onClosed); }, [saver, onClosed]);

  useEffect(() => {
    // Text restored after a refresh goes to the server straight away.
    if (saver.restoredCount > 0) void saver.flushAll();
    window.addEventListener("online", saver.retryFailed);
    return () => {
      window.removeEventListener("online", saver.retryFailed);
      saver.dispose();
    };
  }, [saver]);

  return { entries, setDraft: saver.setDraft, retry: saver.save, flushAll: saver.flushAll, restoredCount: saver.restoredCount };
}
