import type { CSSProperties } from "react";

/** The share of points from which a finished result is celebrated. */
export const celebrationShare = 0.8;

const sparkCount = 12;

/**
 * A ring of small coral sparks that flies out once from a score ring when a result is good (#256).
 * Decoration only (`aria-hidden`): the score itself is written out beside it. Place it inside a
 * positioned box the size of the ring. Styles and timing: `.result-spark` in
 * src/app/micro-interactions.css; with reduced motion nothing is shown.
 */
export function CelebrationSparks({ share }: { share: number }) {
  if (!(share >= celebrationShare)) return null;
  return <span aria-hidden="true" className="result-sparks">
    {Array.from({ length: sparkCount }, (_, index) => <span key={index} className="result-spark"
      style={{ "--spark-angle": `${(360 / sparkCount) * index}deg`, "--spark-distance": index % 2 === 0 ? "7rem" : "5.5rem" } as CSSProperties} />)}
  </span>;
}
