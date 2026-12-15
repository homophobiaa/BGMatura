/**
 * A short entrance for content-tier blocks (DESIGN.md §10.1): the block is built in its final place and
 * only starts from a small offset when it first renders, using `@starting-style`. Browsers without it,
 * and reduced motion (distance tokens become 0), show the finished block; with reduced motion only a
 * fade of at most `base` remains.
 */
export const revealOnEnter =
  "transition-[opacity,translate] duration-(--duration-moderate) ease-enter " +
  "starting:opacity-0 starting:translate-y-(--motion-distance-md) motion-reduce:duration-(--duration-base)";
