import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** The dial's full circle: four hours, so the arc reads as a share of a long sitting. */
const dialMinutes = 240;

/**
 * A clock face whose filled arc is the exam's length: a picture of the „Време“ fact shown beside it.
 * The ring is decorative; anything passed as `children` sits in the middle and stays readable text.
 * With motion welcome the arc fills once when the page opens (`.duration-dial-arc`, public-surfaces.css).
 */
export function DurationDial({ minutes, className, children }: { minutes: number; className?: string; children?: ReactNode }) {
  const share = Math.min(100, Math.max(0, Math.round((minutes / dialMinutes) * 100)));
  return <div className={cn("relative shrink-0", className)}>
    <svg aria-hidden="true" viewBox="0 0 48 48" className="size-full -rotate-90" fill="none">
      <circle cx="24" cy="24" r="20" strokeWidth="5" className="stroke-canvas" />
      <circle cx="24" cy="24" r="20" strokeWidth="5" strokeLinecap="round" pathLength={100} strokeDasharray={`${share} 100`} className="duration-dial-arc stroke-primary" />
    </svg>
    {children && <div className="absolute inset-0 grid place-content-center justify-items-center text-center">{children}</div>}
  </div>;
}
