"use client";

import { useEffect, useState, type CSSProperties } from "react";

import { WorkScene } from "@/features/scenes/components/work-scene";

/** How long the landscape stays awake after a right answer. */
const awakeMs = 5000;

/**
 * The valley above the questions. Its sun climbs with every right answer. It rests while the student reads, and
 * moves for a few seconds only after a right answer (`rightAnswers` grows).
 */
export function PracticeLandscape({ rightAnswers, questionCount }: { rightAnswers: number; questionCount: number }) {
  const [seen, setSeen] = useState(rightAnswers);
  const [awake, setAwake] = useState(false);
  if (rightAnswers !== seen) {
    setSeen(rightAnswers);
    setAwake(rightAnswers > seen);
  }

  useEffect(() => {
    if (!awake) return;
    const rest = setTimeout(() => setAwake(false), awakeMs);
    return () => clearTimeout(rest);
  }, [awake, seen]);

  const style: CSSProperties & Record<"--sunrise", number> = { "--sunrise": questionCount > 0 ? rightAnswers / questionCount : 0 };
  return <div className="practice-landscape full-bleed" style={style}><WorkScene name="wide-practice" className="size-full" awake={awake} /></div>;
}
