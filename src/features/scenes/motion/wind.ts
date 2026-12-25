/**
 * The wind and the small physics behind every living scene (DESIGN.md 10.9). Everything here is a pure
 * function of time and place, so a scene drawn twice is the same scene, and the still picture made ahead
 * of time (scripts/scene-files.ts) is exactly the first frame of the moving one.
 */
export const clamp = (value: number, low = 0, high = 1): number => Math.min(high, Math.max(low, value));

/** A smooth step from 0 to 1. */
export function ease(value: number): number {
  const share = clamp(value);
  return share * share * (3 - 2 * share);
}

/** A repeatable "random" number between 0 and 1. */
export function hash(seed: number): number {
  const value = Math.sin(seed * 127.1 + 11.7) * 43758.5453;
  return value - Math.floor(value);
}

/** Smooth wandering between 0 and 1 that does not repeat. `seed` gives each thing its own path. */
export function noise(time: number, seed = 0): number {
  const step = Math.floor(time);
  const share = ease(time - step);
  return hash(step + seed * 57.3) * (1 - share) + hash(step + 1 + seed * 57.3) * share;
}

/**
 * Wind strength, about 0 to 1, at a place and time: calm spells, then uneven gusts. A gust reaches the
 * left edge first and needs seconds to cross, so things answer it one after another.
 */
export function windAt(x: number, time: number, strength: number): number {
  const local = time - x / 260 + 40;
  const gust = Math.pow(clamp((noise(local * 0.34, 3) - 0.16) / 0.84), 1.35);
  return strength * (0.14 + 0.8 * gust + 0.3 * noise(local * 1.15, 5) * (0.4 + gust));
}

/** Something elastic: it leans towards its target, overshoots a little and settles. */
export class Spring {
  private position = 0;
  private velocity = 0;
  private readonly frequency: number;
  private readonly damping: number;

  constructor(frequency: number, damping: number) {
    this.frequency = frequency;
    this.damping = damping;
  }

  moveTowards(target: number, seconds: number): number {
    const pull = this.frequency * this.frequency * (target - this.position);
    this.velocity += (pull - 2 * this.damping * this.frequency * this.velocity) * seconds;
    this.position += this.velocity * seconds;
    return this.position;
  }
}
