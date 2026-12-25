"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Feedback } from "@/components/ui/feedback";
import { readAttempt } from "@/features/attempts/attempt-client";
import type { AttemptView } from "@/features/attempts/attempt-view";
import { forgetActiveExam } from "@/features/exams/active-exam-record";
import { examAttemptPath, examCatalogPath } from "@/features/exams/exam-paths";
import { PaperScene } from "@/features/scenes/components/paper-scene";
import { FinishedResult, ResultFrame } from "./finished-result";

type Load =
  | { readonly phase: "loading" }
  | { readonly phase: "unavailable"; readonly message: string }
  | { readonly phase: "ready"; readonly view: AttemptView };

/**
 * The result of a finished exam, read through the attempt API with this browser's cookie. An attempt
 * still in progress goes back to the exam; one that is not reachable from this browser says why.
 */
export function ExamResult({ attemptId }: { attemptId: string }) {
  const router = useRouter();
  const [load, setLoad] = useState<Load>({ phase: "loading" });

  useEffect(() => {
    let cancelled = false;
    void readAttempt(attemptId).then((result) => {
      if (cancelled) return;
      if (!result.ok) {
        setLoad({ phase: "unavailable", message: result.status === 404
          ? "Резултатът не е достъпен от този браузър. Той се пази в браузъра, в който е решена матурата, до 30 дни. Ако си бил влязъл в профила си, ще го намериш в „Моята история“."
          : result.message });
        return;
      }
      if (result.value.state === "ACTIVE") { router.replace(examAttemptPath(attemptId)); return; }
      forgetActiveExam(attemptId);
      setLoad({ phase: "ready", view: result.value });
    });
    return () => { cancelled = true; };
  }, [attemptId, router]);

  if (load.phase === "loading") {
    return <ResultFrame share={0} title={null}>
      <div aria-busy="true"><p role="status" className="sr-only">Зареждане на резултата…</p><div aria-hidden="true" className="notebook-sheet min-h-96" /></div>
    </ResultFrame>;
  }
  if (load.phase === "unavailable") {
    return (
      <div className="study-page"><PaperScene scene="wide-lost">
        <h1>Резултатът не е достъпен</h1>
        <Feedback tone="error">{load.message}</Feedback>
        <div className="flex flex-wrap gap-3">
          <Button asChild><Link href="/istoriya">Моята история</Link></Button>
          <Button asChild variant="secondary"><Link href={examCatalogPath}>Пробни матури</Link></Button>
        </div>
      </PaperScene></div>
    );
  }

  return <FinishedResult view={load.view} />;
}
