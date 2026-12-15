import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * A ring whose filled arc pictures a share: points earned, questions answered, or an exam's length.
 * The ring is decorative (`aria-hidden`): the fact it pictures must also be written out, either as
 * `children` in the middle or beside it. With motion welcome the arc fills once when it first renders;
 * `arcClassName` picks how (`.progress-ring-arc` within `base` for the focus tier, in
 * assessment-surfaces.css, or `.duration-dial-arc` within `moderate` for the content tier).
 */
export function ProgressRing({ share, className, arcClassName = "progress-ring-arc", trackClassName = "stroke-canvas", children }: {
  /** Between 0 and 1. Values outside are clamped. */
  share: number;
  className?: string;
  arcClassName?: string;
  trackClassName?: string;
  children?: ReactNode;
}) {
  const percent = Math.min(100, Math.max(0, Math.round(share * 100)));
  return <div className={cn("relative shrink-0", className)}>
    <svg aria-hidden="true" focusable="false" viewBox="0 0 48 48" className="size-full -rotate-90" fill="none">
      <circle cx="24" cy="24" r="20" strokeWidth="5" className={trackClassName} />
      {percent > 0 && <circle cx="24" cy="24" r="20" strokeWidth="5" strokeLinecap="round" pathLength={100}
        strokeDasharray={`${percent} 100`} className={cn(arcClassName, "stroke-primary")} />}
    </svg>
    {children && <div className="absolute inset-0 grid place-content-center justify-items-center text-center">{children}</div>}
  </div>;
}
