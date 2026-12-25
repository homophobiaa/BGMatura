"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Feedback } from "@/components/ui/feedback";
import { practiceSessionPath } from "../practice-paths";
import type { PracticeSelection } from "../practice-selection";
import { retryPracticeMistakes, startPracticeAttempt } from "./practice-api";

/** Starts a new anonymous practice session. Every press after a finished one starts a fresh attempt. */
export function StartPracticeButton({ from, label = "Започни упражнение", variant = "default", className }: {
  /** A choice of topics and works, or a finished attempt whose mistakes come back. */
  from: PracticeSelection | { mistakesOf: string };
  label?: string; variant?: "default" | "secondary"; className?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);

  async function start() {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    const result = await ("mistakesOf" in from ? retryPracticeMistakes(from.mistakesOf) : startPracticeAttempt(from));
    if (result.ok) {
      router.push(practiceSessionPath(result.value.id));
      return;
    }
    inFlight.current = false;
    setBusy(false);
    setError(result.message);
  }

  return <div className="space-y-3">
    <Button type="button" variant={variant} className={className} busy={busy} onClick={() => { void start(); }}>{label}</Button>
    {error && <Feedback tone="error">{error}</Feedback>}
  </div>;
}
