import type { ReactNode } from "react";

import { ProgressRing } from "@/components/progress-ring";

/** The dial's full circle: four hours, so the arc reads as a share of a long sitting. */
const dialMinutes = 240;

/**
 * A clock face whose filled arc is the exam's length: a picture of the „Време“ fact shown beside it.
 * The ring is decorative; anything passed as `children` sits in the middle and stays readable text.
 * With motion welcome the arc fills once when the page opens (`.duration-dial-arc`, public-surfaces.css).
 */
export function DurationDial({ minutes, className, children }: { minutes: number; className?: string; children?: ReactNode }) {
  return <ProgressRing share={minutes / dialMinutes} arcClassName="duration-dial-arc" {...(className ? { className } : {})}>{children}</ProgressRing>;
}
