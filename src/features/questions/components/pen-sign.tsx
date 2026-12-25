/** A tick or a cross as if drawn with a pen. Decorative: words beside it, or an accessible name, carry the meaning. */
export function PenSign({ right, className }: { right: boolean; className?: string }) {
  return <svg aria-hidden="true" focusable="false" viewBox="0 0 40 40" className={`pen-sign shrink-0 ${className ?? ""}`}>
    <path pathLength={1} d={right ? "M6 22L16 32L35 7" : "M9 9L31 31M31 9L9 31"} />
  </svg>;
}
