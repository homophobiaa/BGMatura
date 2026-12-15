import type { CSSProperties } from "react";

/**
 * A whole number that counts up to its value (#255). The number itself is the element's text, so it
 * is what screen readers, crawlers, copy, and browsers without support get; with motion welcome, a
 * generated counter painted over it counts from `from` to `value` (`.count-up` in
 * src/app/scroll-motion.css). `trigger="load"` counts once when the page opens, for numbers in the
 * first screen; `trigger="scroll"` scrubs the count with the scroll as the number enters the viewport.
 */
export function CountUp({ value, from = 0, trigger = "load", className }: {
  value: number;
  from?: number;
  trigger?: "load" | "scroll";
  className?: string;
}) {
  // Counters are integers; anything else is shown as it is.
  if (!Number.isSafeInteger(value) || !Number.isSafeInteger(from)) return <span className={className}>{value}</span>;
  const style = { "--count-from": Math.min(from, value), "--count-to": value } as CSSProperties;
  return <span className={className ? `count-up ${className}` : "count-up"} data-trigger={trigger} style={style}>{value}</span>;
}

/** Facts and counts are often strings such as "12"; this tells whether one can count up. */
export function isCountableNumber(text: string): boolean {
  return /^\d{1,6}$/.test(text);
}
