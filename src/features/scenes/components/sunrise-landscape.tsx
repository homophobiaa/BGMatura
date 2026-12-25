"use client";

import { useEffect, useState, type CSSProperties } from "react";

import { cn } from "@/lib/utils";
import { WorkScene } from "./work-scene";

/** How long the landscape stays awake after its sun has climbed. */
const awakeMs = 5000;

/**
 * The valley above a practice and above a result. Its sun stands as high as `share` (0 to 1) of the answers is right.
 * It rests while the student reads, and moves for a few seconds only when the sun climbs.
 */
export function SunriseLandscape({ share, className }: { share: number; className?: string }) {
  const [seen, setSeen] = useState(share);
  const [awake, setAwake] = useState(false);
  if (share !== seen) {
    setSeen(share);
    setAwake(share > seen);
  }

  useEffect(() => {
    if (!awake) return;
    const rest = setTimeout(() => setAwake(false), awakeMs);
    return () => clearTimeout(rest);
  }, [awake, seen]);

  const style: CSSProperties & Record<"--sunrise", number> = { "--sunrise": share };
  return <div className={cn("sunrise-landscape full-bleed", className)} style={style}><WorkScene name="wide-practice" className="size-full" awake={awake} /></div>;
}
