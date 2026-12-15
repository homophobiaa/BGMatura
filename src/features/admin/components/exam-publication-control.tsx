"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Feedback } from "@/components/ui/feedback";
import type { ExamProblems } from "../exam-draft";
import { savedRecordSchema, sendEditorialCommand } from "./editorial-request";
import { ExamProblemList } from "./exam-problem-list";

type Outcome = { tone: "success" | "error"; text: string; problems: ExamProblems };

/**
 * Publish or unpublish one exam from the list. The server checks readiness again and
 * its reasons are shown in place. After a change the list re-renders with the same
 * URL, so the editor's search and filters stay as they were.
 */
export function ExamPublicationControl({ id, title, status }: { id: string; title: string; status: "DRAFT" | "PUBLISHED" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const inFlight = useRef(false);
  const outcomeId = `exam-${id}-publication`;

  async function change(publish: boolean) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    try {
      const result = await sendEditorialCommand("exam", { operation: publish ? "publish" : "unpublish", id }, savedRecordSchema);
      if (!result.ok) {
        setOutcome({ tone: "error", text: result.message, problems: result.fields });
        return;
      }
      setConfirming(false);
      setOutcome({ tone: "success", text: publish ? "Матурата е публикувана." : "Матурата е свалена от публикация и е чернова.", problems: {} });
      router.refresh();
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return <div className="space-y-3">
    <div className="flex flex-wrap gap-2">
      {status === "DRAFT" && <Button type="button" busy={busy} aria-describedby={outcome ? outcomeId : undefined}
        aria-label={`Публикувай „${title}“`} onClick={() => { void change(true); }}>Публикувай</Button>}
      {status === "PUBLISHED" && !confirming && <Button type="button" variant="secondary" disabled={busy}
        aria-label={`Свали „${title}“ от публикация`} onClick={() => { setOutcome(null); setConfirming(true); }}>Свали от публикация</Button>}
    </div>
    {status === "PUBLISHED" && confirming && <div role="group" aria-label="Потвърждение" className="space-y-3 rounded-md bg-canvas p-3">
      <p>Матурата ще изчезне от каталога и няма да може да се започва. Започнатите опити се запазват. Да я сваля ли?</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" busy={busy} onClick={() => { void change(false); }}>Да, свали</Button>
        <Button type="button" variant="secondary" disabled={busy} onClick={() => setConfirming(false)}>Откажи</Button>
      </div>
    </div>}
    {outcome && <div id={outcomeId}>
      <Feedback tone={outcome.tone}>
        <p>{outcome.text}</p>
        {Object.keys(outcome.problems).length > 0 && <div className="mt-2 text-body"><ExamProblemList problems={outcome.problems} /></div>}
      </Feedback>
    </div>}
  </div>;
}
