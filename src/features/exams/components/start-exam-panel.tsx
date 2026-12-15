"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Hourglass } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Feedback } from "@/components/ui/feedback";
import { startExamAttempt } from "@/features/attempts/attempt-client";
import { examAttemptPath } from "../exam-paths";
import { formatDuration } from "../exam-presentation";

/**
 * The explicit start of a timed exam. The first press only asks for confirmation, because the server
 * starts the clock the moment the attempt is created. Every confirmed start creates a new attempt, so a
 * second start never replaces an earlier result.
 */
export function StartExamPanel({ examId, durationMinutes }: { examId: string; durationMinutes: number }) {
  const router = useRouter();
  const [phase, setPhase] = useState<"idle" | "confirming" | "starting">("idle");
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);

  async function start() {
    if (inFlight.current) return;
    inFlight.current = true;
    setPhase("starting");
    setError(null);
    const result = await startExamAttempt(examId);
    if (result.ok) {
      router.push(examAttemptPath(result.value.id));
      return;
    }
    inFlight.current = false;
    setPhase("confirming");
    setError(result.status === 404 || result.code === "not-found"
      ? "Този вариант вече не е достъпен. Избери друг от списъка с матури."
      : result.message);
  }

  return (
    <div className="space-y-4">
      {phase === "idle" ? (
        <Button type="button" className="w-full sm:w-auto" onClick={() => setPhase("confirming")}>Започни матурата</Button>
      ) : (
        <div role="group" aria-labelledby="start-confirm" className="space-y-4 rounded-lg bg-canvas p-4 transition-opacity duration-(--duration-base) ease-standard starting:opacity-0 md:p-6">
          <p id="start-confirm" className="flex items-start gap-3 text-ink">
            <Hourglass aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
            <span>Часовникът тръгва веднага и спира чак след {formatDuration(durationMinutes)}, дори да затвориш страницата. Готов ли си?</span>
          </p>
          <div className="flex flex-wrap gap-3">
            <Button type="button" busy={phase === "starting"} onClick={() => { void start(); }}>Да, започни сега</Button>
            <Button type="button" variant="secondary" disabled={phase === "starting"} onClick={() => { setPhase("idle"); setError(null); }}>Не още</Button>
          </div>
        </div>
      )}
      {error && <Feedback tone="error">{error}</Feedback>}
    </div>
  );
}
