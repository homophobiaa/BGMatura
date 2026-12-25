import { clamp, ease, hash, noise, Spring, windAt } from "./wind.ts";

/**
 * One mover per kind of thing. A drawing marks an element with `data-move="<kind>"` and gives it numbers in
 * `data-with` (rows split by ";", numbers by spaces); the mover redraws only that element. Nothing loops:
 * everything answers the scene's one wind, or wanders by itself (DESIGN.md 10.9).
 */
export interface SceneClock {
  /** Seconds since the scene began. */
  time: number;
  /** How hard the wind blows here: about 0.3 for a still lake, 1 usual, 1.5 for a storm. */
  readonly wind: number;
  /** False while the still picture is made, so rare events such as lightning are not frozen into it. */
  live: boolean;
}

export type Update = (seconds: number) => void;
type Mover = (element: Element, clock: SceneClock) => Update;

const short = (value: number): string => value.toFixed(1);

function rows(element: Element): number[][] {
  return (element.getAttribute("data-with") ?? "").split(";").map((row) => row.split(" ").map(Number));
}

/** The first row, with 0 for anything left out. */
function numbers(element: Element): (index: number) => number {
  const [first = []] = rows(element);
  return (index) => first[index] ?? 0;
}

const children = (element: Element): Element[] => [...element.children];
const wind = (clock: SceneClock, x: number): number => windAt(x, clock.time, clock.wind);

/**
 * The path of a bending thing at rest. The still picture already holds it bent, so the resting path is kept
 * beside it in `data-rest`.
 */
function restingPath(path: Element): string[] {
  const rest = path.getAttribute("data-rest") ?? path.getAttribute("d") ?? "";
  path.setAttribute("data-rest", rest);
  return rest.match(/[A-Z]|-?[\d.]+/gu) ?? [];
}

/** Moves every point of an absolute path. */
function reshape(parts: readonly string[], move: (x: number, y: number) => readonly [number, number]): string {
  let result = "";
  let x: number | null = null;
  for (const part of parts) {
    if (/[A-Z]/u.test(part)) result += part;
    else if (x === null) x = Number(part);
    else {
      const [movedX, movedY] = move(x, Number(part));
      result += `${movedX.toFixed(2)} ${movedY.toFixed(2)} `;
      x = null;
    }
  }
  return result;
}

export const movers = {
  /** A tree of paths growing up from (0, 0). `x size heavy height`: an oak answers late, a poplar quickly. */
  tree(element, clock) {
    const at = numbers(element);
    const x = at(0);
    const size = at(1) || 1;
    const heavy = at(2) === 1;
    const height = at(3) || (heavy ? 80 : 104);
    const body = new Spring(((heavy ? 2.1 : 2.7) / Math.sqrt(size)) * (0.9 + hash(x) * 0.2), heavy ? 0.2 : 0.15);
    const tip = new Spring((heavy ? 4.6 : 5.4) / Math.sqrt(size), 0.22);
    const paths = children(element).map((path) => ({ path, parts: restingPath(path) }));
    return (seconds) => {
      const push = wind(clock, x);
      const lean = body.moveTowards(push * (heavy ? 6.5 : 13), seconds);
      const flick = tip.moveTowards(push * (heavy ? 2 : 4.5) * (0.5 + noise(clock.time * 2.3, x)), seconds);
      for (const { path, parts } of paths) {
        path.setAttribute("d", reshape(parts, (px, py) => {
          const share = clamp(-py / height, 0, 1.2);
          return [px + lean * Math.pow(share, 1.7) + flick * share ** 3, py + lean * lean * share * share * 0.012];
        }));
      }
    };
  },

  /** Rows of `x y height curve lean`: one path of blades, each with its own stiffness. */
  grass(element, clock) {
    const blades = rows(element).map(([x = 0, y = 0, height = 1, curve = 0, lean = 0]) => ({ x, y, height, curve, lean, sway: new Spring(6 + hash(x + height) * 4, 0.28) }));
    return (seconds) => {
      let path = "";
      for (const { x, y, height, curve, lean, sway } of blades) {
        const push = sway.moveTowards(wind(clock, x) * height * 0.8, seconds);
        path += `M${x} ${y}q${short(curve + push * 0.25)} ${short(-height * 0.6)} ${short(lean + push)} ${short(-height + (push * push / height) * 0.45)}`;
      }
      element.setAttribute("d", path);
    };
  },

  /** `x y height`: a stem (first child) with whatever it carries drawn at its top. */
  flower(element, clock) {
    const at = numbers(element);
    const [x, y, height] = [at(0), at(1), at(2)];
    const [stem, ...heads] = children(element);
    const sway = new Spring(4.2 + hash(x) * 1.6, 0.17);
    return (seconds) => {
      const push = sway.moveTowards(wind(clock, x) * height * 0.6, seconds);
      const drop = (push * push / height) * 0.4;
      stem?.setAttribute("d", `M${short(x)} ${short(y)}Q${short(x)} ${short(y - height * 0.6)} ${short(x + push)} ${short(y - height + drop)}`);
      for (const head of heads) head.setAttribute("transform", `translate(${short(push)} ${short(drop)})`);
    };
  },

  /** Rows of `x y height bend`: stalks (path, then ear, for each row). */
  wheat(element, clock) {
    const parts = children(element);
    const stalks = rows(element).map(([x = 0, y = 0, height = 1, bend = 0], index) => ({ x, y, height, bend, stalk: parts[index * 2], ear: parts[index * 2 + 1], sway: new Spring(4 + hash(index) * 2, 0.2) }));
    return (seconds) => {
      for (const { x, y, height, bend, stalk, ear, sway } of stalks) {
        const push = Math.min(bend + sway.moveTowards(wind(clock, x * 3) * height * 0.36, seconds), height * 0.85);
        const topX = x + push;
        const topY = y - Math.sqrt(height * height - push * push * 0.8);
        stalk?.setAttribute("d", `M${x} ${y}Q${short(x + push * 0.12)} ${short(y - height * 0.66)} ${short(topX)} ${short(topY)}`);
        ear?.setAttribute("transform", `translate(${short(topX + 3)} ${short(topY + 3)}) rotate(${short(96 + (push / height) * 50)})`);
      }
    };
  },

  /** `x y`: smoke rising from a chimney. Each slice keeps the push it got on leaving, so bends travel up. */
  smoke(element, clock) {
    const at = numbers(element);
    const [x, y, scale] = [at(0), at(1), at(2) || 1];
    const seed = hash(x + y) * 90;
    return () => {
      const left: string[] = [];
      const right: string[] = [];
      const points: [number, number][] = [];
      for (let slice = 0; slice < 15; slice += 1) {
        const age = slice * 0.4;
        const born = clock.time - age + 50;
        const drift = windAt(x, clock.time - age * 0.5, clock.wind) * age * 8 + (noise(born * 0.8, seed) - 0.5) * age * 7 + (noise(born * 1.9, seed + 4) - 0.5) * age * 1.3;
        const half = (2.6 + age * 1.9) * (0.72 + 0.56 * noise(born * 1.1, seed + 9));
        const height = y - (age * 19 - age * age * 0.75) * scale;
        points.push([x + (drift - half) * scale, height]);
        right.push(`${x + (drift + half) * scale} ${height}`);
      }
      const outline = [...points, ...right.reverse().map((point) => point.split(" ").map(Number) as [number, number])];
      const [first] = outline;
      if (!first) return;
      left.push(`M${short(first[0])} ${short(first[1])}`);
      for (let index = 1; index < outline.length - 1; index += 1) {
        const [px, py] = outline[index] ?? first;
        const [nextX, nextY] = outline[index + 1] ?? first;
        left.push(`Q${short(px)} ${short(py)} ${short((px + nextX) / 2)} ${short((py + nextY) / 2)}`);
      }
      element.setAttribute("d", `${left.join("")}Z`);
    };
  },

  /** `x speed room`: drifts to the right and comes back in from the left, `room` wide. */
  cloud(element, clock) {
    const at = numbers(element);
    const [x, speed, room] = [at(0), at(1), at(2) || 720];
    return () => element.setAttribute("transform", `translate(${(((x + 210 + clock.time * speed) % room) - 210 - x).toFixed(2)} 0)`);
  },

  /** `fromX fromY toX toY size`: birds that beat, glide and shrink as they fly off into the distance. */
  birds(element, clock) {
    const at = numbers(element);
    const [fromX, fromY, toX, toY, size] = [at(0), at(1), at(2), at(3), at(4) || 1];
    const flock = children(element).map((path, index) => ({ path, index, phase: hash(index) * Math.PI * 2, offsetX: [0, 62, 104, 178, 230][index] ?? 0, offsetY: [0, -34, 26, 6, -20][index] ?? 0 }));
    let distance = 9;
    return (seconds) => {
      distance += seconds;
      if (distance > 78) distance = -4;
      const near = 1 / (1 + Math.max(distance, 0) * 0.05);
      for (const bird of flock) {
        const beat = ease((noise(clock.time * 0.33 + bird.index * 0.21, 21 + bird.index) - 0.38) * 5);
        bird.phase += seconds * Math.PI * 2 * (2 + bird.index * 0.13);
        const swing = (lag: number) => 0.2 + beat * 0.46 * Math.sin(bird.phase - lag + 0.45 * Math.sin(bird.phase - lag)) + beat * 0.08;
        const inner = -7.5 * Math.sin(swing(0)) - 3.4;
        const outer = swing(0.85);
        const tipX = 11 * Math.cos(outer * 0.8);
        const tipY = -11 * Math.sin(outer);
        bird.path.setAttribute("d", `M${short(-tipX)} ${short(tipY)}Q-5.5 ${short(inner)} 0 0Q5.5 ${short(inner)} ${short(tipX)} ${short(tipY)}`);
        const x = toX + (fromX + (bird.offsetX + noise(clock.time * 0.16, bird.index + 40) * 34) * size - toX) * near;
        const y = toY + (fromY + (bird.offsetY + noise(clock.time * 0.2, bird.index + 50) * 40) * size - toY) * near + beat * Math.cos(bird.phase) * 1.1 * near;
        bird.path.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${(2 * near * size).toFixed(3)})`);
        bird.path.setAttribute("opacity", distance < 0 ? "0" : clamp((near - 0.18) * 14).toFixed(2));
      }
    };
  },

  /** Light on water: rows of `left right y`, each stretching, shrinking and sliding on its own. */
  glint(element, clock) {
    const lines = rows(element);
    return () => element.setAttribute("d", lines.map(([left = 0, right = 0, y = 0], index) => {
      const half = (right - left) / 2;
      const centre = (left + right) / 2 + (noise(clock.time * 0.55, index + 60) - 0.5) * half * 0.5;
      const width = half * (0.5 + 0.62 * noise(clock.time * 0.8, index + 70));
      return `M${short(centre - width)} ${y}H${short(centre + width)}`;
    }).join(""));
  },

  /** `y height speed bottom width`: a band of waves whose crests travel. Swells of three lengths never line up twice. */
  waves(element, clock) {
    const at = numbers(element);
    const [y, height, speed, bottom, width] = [at(0), at(1), at(2), at(3), at(4) || 300];
    return () => {
      const seconds = clock.time * speed;
      const swell = (x: number) => Math.sin(x / 31 - seconds) * 0.55 + Math.sin(x / 19 - seconds * 1.37 + y) * 0.3 + (noise(x / 24 - seconds * 0.8, y) - 0.5) * 0.7;
      let path = `M-10 ${short(y + swell(-10) * height)}`;
      for (let x = 0; x <= width + 10; x += 10) path += `L${x} ${short(y + swell(x) * height)}`;
      element.setAttribute("d", `${path}V${bottom}H-10Z`);
    };
  },

  /** Every fourth star flickers. */
  stars(element, clock) {
    const some = children(element).filter((_, index) => index % 4 === 0).map((star, index) => ({ star, index, usual: Number(star.getAttribute("data-rest") ?? star.getAttribute("opacity")) }));
    for (const { star, usual } of some) star.setAttribute("data-rest", String(usual));
    return () => {
      for (const { star, index, usual } of some) star.setAttribute("opacity", (usual * (0.2 + 1.1 * noise(clock.time * 1.7, index + 80))).toFixed(2));
    };
  },

  /** `middle bottom height`: a flame, nearly still until a draught disturbs it. Paths are the flame, circles its glow. */
  flame(element, clock) {
    const at = numbers(element);
    const [middle, bottom, height] = [at(0), at(1), at(2) || 80];
    const paths = [...element.querySelectorAll("path")].map((path, index) => ({ path, index, parts: restingPath(path), lean: new Spring(index ? 11 : 8, 0.5) }));
    const glow = [...element.querySelectorAll("circle")].map((circle) => {
      const usual = Number(circle.getAttribute("data-rest") ?? circle.getAttribute("opacity"));
      circle.setAttribute("data-rest", String(usual));
      return { circle, usual };
    });
    return (seconds) => {
      const time = clock.time + middle;
      const draught = ease((noise(time * 0.3 + 0.4, 31) - 0.52) * 3.4);
      const lift = 1 + (noise(time * 3.4, 32) - 0.5) * 0.035 + draught * (noise(time * 6, 33) - 0.55) * 0.13;
      const push = ((noise(time * 0.9, 34) - 0.5) * 5 + draught * (noise(time * 2.3, 35) - 0.42) * 26) * (height / 86);
      for (const { path, index, parts, lean } of paths) {
        const bend = lean.moveTowards(push * (index ? 0.62 : 1), seconds);
        path.setAttribute("d", reshape(parts, (x, y) => {
          const share = clamp((bottom - y) / height);
          return [middle + (x - middle) * (2 - lift) + bend * share * share, bottom - (bottom - y) * lift];
        }));
      }
      const light = 0.93 + (lift - 1) * 1.3 + (noise(time * 1.6, 36) - 0.5) * 0.05;
      for (const { circle, usual } of glow) circle.setAttribute("opacity", (usual * light).toFixed(3));
    };
  },

  /** `lowest`: light that wavers, from a hearth or a lamp in another room. */
  flicker(element, clock) {
    const lowest = numbers(element)(0) || 0.7;
    const seed = hash(lowest * 31) * 40;
    return () => element.setAttribute("opacity", (lowest + (1 - lowest) * (0.65 * noise(clock.time * 1.9, seed) + 0.35 * noise(clock.time * 5.2, seed + 1))).toFixed(3));
  },

  /** `pivotX pivotY degrees frequency resting`: something that hangs or hinges and swings in the wind. */
  sway(element, clock) {
    const at = numbers(element);
    const [x, y, degrees, frequency, resting] = [at(0), at(1), at(2), at(3) || 3, at(4)];
    const swing = new Spring(frequency * (0.92 + hash(x + y) * 0.16), 0.13);
    return (seconds) => element.setAttribute("transform", `rotate(${(resting + swing.moveTowards((wind(clock, x) - 0.25) * degrees, seconds)).toFixed(2)} ${x} ${y})`);
  },

  /** `alongX alongY pace turn x y`: wanders slowly around its place: a boat, fog, breathing. */
  drift(element, clock) {
    const at = numbers(element);
    const [alongX, alongY, pace, turn, x, y] = [at(0), at(1), at(2) || 0.5, at(3), at(4), at(5)];
    const seed = hash(alongX + alongY * 3 + x + y) * 70;
    return () => {
      const move = `translate(${((noise(clock.time * pace, seed) - 0.5) * 2 * alongX).toFixed(2)} ${((noise(clock.time * pace * 1.3, seed + 2) - 0.5) * 2 * alongY).toFixed(2)})`;
      element.setAttribute("transform", turn ? `${move} rotate(${((noise(clock.time * pace * 1.1, seed + 5) - 0.5) * 2 * turn).toFixed(2)} ${x} ${y})` : move);
    };
  },

  /** `x y degreesPerSecond`: turns evenly, a little faster and slower, like a mill wheel. */
  turn(element, clock) {
    const at = numbers(element);
    let angle = 0;
    return (seconds) => {
      angle = (angle + at(2) * (0.7 + 0.6 * noise(clock.time * 0.3, 7)) * seconds) % 360;
      element.setAttribute("transform", `rotate(${angle.toFixed(2)} ${at(0)} ${at(1)})`);
    };
  },

  /**
   * `left right top bottom fallSpeed tumble`: leaves, petals or snow coming down. Each child is drawn around
   * (0, 0), rides the wind, swings from side to side and sinks; `tumble` 0 is for snow.
   */
  fall(element, clock) {
    const at = numbers(element);
    const [left, right, top, bottom, speed, tumble] = [at(0), at(1), at(2), at(3), at(4) || 24, at(5)];
    const bits = children(element).map((bit, index) => ({ bit, index, drop: index, x: left + hash(index) * (right - left), y: top + hash(index + 50) * (bottom - top), turn: hash(index) * 360, pace: 0.7 + hash(index + 9) * 0.6 }));
    return (seconds) => {
      for (const bit of bits) {
        const push = wind(clock, bit.x);
        const side = Math.sin(clock.time * (0.9 + bit.pace) + bit.index * 2.4);
        bit.x += (push * speed * 1.5 + side * speed * 0.4) * bit.pace * seconds;
        bit.y += speed * bit.pace * (1 - push * 0.35 + Math.abs(side) * 0.25) * seconds;
        bit.turn += (20 + push * 90) * tumble * seconds * (bit.index % 2 ? 1 : -1);
        if (bit.y > bottom || bit.x > right + 30) {
          bit.drop += 31;
          bit.x = left - 20 + hash(bit.drop) * (right - left);
          bit.y = top;
        }
        const edge = Math.min((bit.y - top) / 14, (bottom - bit.y) / 14, 1);
        const flat = tumble ? ` scale(1 ${(0.35 + 0.65 * Math.abs(Math.sin(bit.turn * 0.021 + bit.index))).toFixed(2)})` : "";
        bit.bit.setAttribute("transform", `translate(${short(bit.x)} ${short(bit.y)}) rotate(${short(bit.turn * tumble)})${flat}`);
        bit.bit.setAttribute("opacity", clamp(edge).toFixed(2));
      }
    };
  },

  /** `count left right ground`: rain in two depths (first and second child) with splashes (third) where near drops land. */
  rain(element, clock) {
    const at = numbers(element);
    const [count, left, right, ground] = [at(0) || 58, at(1), at(2) || 300, at(3) || 340];
    const [thin, thick, splash] = children(element);
    const slant = 0.16 + clock.wind * 0.1;
    const width = right - left + 130;
    const drops = Array.from({ length: count }, (_, index) => {
      const near = index % 3 === 0;
      return { near, drop: index, x: left - 100 + hash(index) * width, y: hash(index + 50) * 430, land: near ? ground + hash(index + 90) * 84 : ground - 50 + hash(index + 90) * 80, speed: (near ? 520 : 360) * (0.9 + hash(index + 130) * 0.2), length: near ? 27 : 17 };
    });
    let splashes: { x: number; y: number; age: number }[] = [];
    return (seconds) => {
      let far = "";
      let close = "";
      let landed = "";
      for (const drop of drops) {
        drop.y += drop.speed * seconds;
        drop.x += drop.speed * seconds * slant;
        if (drop.y > drop.land) {
          if (drop.near) splashes.push({ x: drop.x, y: drop.land, age: 0 });
          drop.drop += 97;
          drop.y = -30 - hash(drop.drop) * 60;
          drop.x = left - 100 + hash(drop.drop + 7) * width;
        }
        const top = Math.max(-40, drop.y - drop.length);
        const piece = `M${short(drop.x - (drop.y - top) * slant)} ${short(top)}L${short(drop.x)} ${short(drop.y)}`;
        if (drop.near) close += piece;
        else far += piece;
      }
      splashes = splashes.filter((one) => (one.age += seconds) < 0.2);
      for (const { x, y, age } of splashes) {
        const share = age / 0.2;
        landed += `M${short(x - 1.5 - 4 * share)} ${short(y - 6 * share + 5 * share * share)}l-1.6 -1.5M${short(x + 1.5 + 5 * share)} ${short(y - 7 * share + 6 * share * share)}l1.6 -1.5`;
      }
      thin?.setAttribute("d", far || "M0 0");
      thick?.setAttribute("d", close || "M0 0");
      splash?.setAttribute("d", landed || "M0 0");
    };
  },

  /** Rows of `x y half`: rings opening on puddles or a pond, one child ellipse per ring. */
  ripples(element) {
    const pools = rows(element);
    const rings = children(element).map((ring, index) => ({ ring, drop: index * 13, age: -hash(index) * 1.4 }));
    return (seconds) => {
      for (const one of rings) {
        one.age += seconds;
        if (one.age > 1.1) {
          one.age = -hash(one.drop) * 0.9;
          one.drop += 5;
        }
        const [x = 0, y = 0, half = 30] = pools[one.drop % pools.length] ?? [];
        const share = clamp(one.age / 1.1);
        const radius = 1 + 14 * Math.sqrt(share);
        one.ring.setAttribute("cx", short(x + (hash(one.drop + 3) * 2 - 1) * Math.max(half - 12, 0)));
        one.ring.setAttribute("cy", short(y + (hash(one.drop + 8) - 0.5) * 3));
        one.ring.setAttribute("rx", short(radius));
        one.ring.setAttribute("ry", short(radius * 0.24));
        one.ring.setAttribute("opacity", one.age < 0 ? "0" : ((1 - share) * 0.75).toFixed(2));
      }
    };
  },

  /** Hailstones (circles after the first child, the streaks) that fall, bounce once and vanish. */
  hail(element) {
    const [streaks, ...circles] = children(element);
    const stones = circles.map((circle, index) => ({ circle, drop: index, radius: Number(circle.getAttribute("r")), x: hash(index) * 380 - 80, y: 90 + hash(index + 40) * 300, land: 325 + hash(index + 80) * 92, hop: -1 }));
    return (seconds) => {
      let falling = "";
      for (const stone of stones) {
        let up = 0;
        if (stone.hop < 0) {
          const speed = 300 + stone.radius * 42;
          stone.y += speed * seconds;
          stone.x += speed * seconds * 0.3;
          if (stone.y >= stone.land) {
            stone.y = stone.land;
            stone.hop = 0;
          }
        } else {
          stone.hop += seconds;
          stone.x += 26 * seconds;
          up = Math.max(0, 62 * stone.hop - 230 * stone.hop * stone.hop);
          if (stone.hop > 0.3) {
            stone.drop += 71;
            stone.hop = -1;
            up = 0;
            stone.y = 40 + hash(stone.drop) * 60;
            stone.x = hash(stone.drop + 5) * 380 - 90;
            stone.land = 325 + hash(stone.drop + 9) * 92;
          }
        }
        if (stone.hop < 0) falling += `M${short(stone.x - 4.8)} ${short(stone.y - 16)}L${short(stone.x - 1.2)} ${short(stone.y - 4)}`;
        stone.circle.setAttribute("cx", short(stone.x));
        stone.circle.setAttribute("cy", short(stone.y - up));
        stone.circle.setAttribute("opacity", stone.hop < 0 ? clamp((stone.y - 60) / 60).toFixed(2) : (1 - ease((stone.hop - 0.14) * 6)).toFixed(2));
      }
      streaks?.setAttribute("d", falling || "M0 0");
    };
  },

  /** Rare lightning: two soft pulses, then a long dark. Children: the lit sky, the bolt, its side arm. */
  storm(element, clock) {
    const [flash, bolt, branch] = children(element);
    const crooked = (startX: number, startY: number, end: number, lean: number, seed: number) => {
      let [x, y, step] = [startX, startY, seed];
      const points = [`${short(x)} ${short(y)}`];
      while (y < end) {
        y += 8 + hash(step) * 17;
        x += lean + (hash(step + 1) - 0.5) * 26;
        step += 2;
        points.push(`${short(x)} ${short(Math.min(y, end))}`);
      }
      return points;
    };
    const strike = (seed: number) => {
      const points = crooked(70 + hash(seed) * 180, 96, 262, (hash(seed + 1) - 0.5) * 9, seed + 2);
      const [forkX = 150, forkY = 140] = (points[3] ?? "").split(" ").map(Number);
      bolt?.setAttribute("d", `M${points.join("L")}`);
      branch?.setAttribute("d", `M${crooked(forkX, forkY, 215, hash(seed + 1) < 0.5 ? 9 : -9, seed + 60).join("L")}`);
    };
    let next = 7.2;
    let struck = -9;
    strike(4);
    return () => {
      if (!clock.live) return;
      if (clock.time > next) {
        struck = clock.time;
        next = clock.time + 9 + hash(clock.time) * 12;
        strike(struck);
      }
      const age = clock.time - struck;
      const light = age < 0.07 ? 1 : age < 0.15 ? 0.35 : age < 0.22 ? 0.9 : Math.max(0, 0.9 * (1 - (age - 0.22) / 0.5));
      bolt?.setAttribute("opacity", light.toFixed(2));
      branch?.setAttribute("opacity", (light * 0.6).toFixed(2));
      flash?.setAttribute("opacity", (light * 0.2).toFixed(3));
    };
  },

  /** Lit windows (class `pane`): now and then somebody puts a lamp out, or lights one. */
  lamps(element, clock) {
    const panes = [...element.querySelectorAll(".pane")];
    const lit = panes.map(() => true);
    let next = 5;
    let changing = -1;
    let began = 0;
    return () => {
      if (!clock.live || panes.length === 0) return;
      if (clock.time > next) {
        changing = Math.floor(hash(next) * panes.length);
        lit[changing] = !lit[changing];
        began = clock.time;
        next = clock.time + 2.5 + hash(clock.time) * 5;
      }
      if (changing < 0) return;
      const lighting = lit[changing] === true;
      const share = ease((clock.time - began) / (lighting ? 0.9 : 0.35));
      panes[changing]?.setAttribute("opacity", (0.16 + 0.84 * (lighting ? share : 1 - share)).toFixed(2));
      if (share === 1) changing = -1;
    };
  },

  /** `left right top bottom`: fireflies or sparks that wander and glow, each in its own time. */
  fireflies(element, clock) {
    const at = numbers(element);
    const [left, right, top, bottom] = [at(0), at(1), at(2), at(3)];
    const flies = children(element).map((fly, index) => ({ fly, index, x: left + hash(index + 5) * (right - left), y: top + hash(index + 25) * (bottom - top), pace: 0.28 + hash(index + 45) * 0.2 }));
    return () => {
      for (const { fly, index, x, y, pace } of flies) {
        const share = (clock.time * pace + hash(index)) % 1;
        fly.setAttribute("transform", `translate(${short(x + (noise(clock.time * 0.23, index + 130) - 0.5) * 60)} ${short(y + (noise(clock.time * 0.31, index + 150) - 0.5) * 34)})`);
        fly.setAttribute("opacity", (share < 0.12 ? ease(share / 0.12) : 1 - ease((share - 0.12) / 0.45)).toFixed(2));
      }
    };
  },
  /**
   * `x top water width`: now and then one leaf (first child) comes loose, drifts down to the water and makes a
   * single ring (second child) that opens and fades. Between leaves nothing happens for a while.
   */
  leaf(element) {
    const at = numbers(element);
    const [x, top, water, width] = [at(0), at(1), at(2), at(3) || 40];
    const [leaf, ring] = children(element);
    const fallSeconds = (water - top) / 26;
    const ringSeconds = 4.5;
    let age = 1.5;
    let drop = 1;
    return (seconds) => {
      age += seconds;
      if (age > fallSeconds + ringSeconds + 3 + hash(drop) * 5) {
        age = 0;
        drop += 1;
      }
      const share = clamp(age / fallSeconds);
      const landing = x + (hash(drop + 3) - 0.5) * width;
      const swing = Math.sin(age * 2.1) * 13 * (1 - share * 0.7);
      leaf?.setAttribute("transform", `translate(${short(landing + swing)} ${short(top + (water - top) * share)}) rotate(${short(share < 1 ? Math.cos(age * 2.1) * 42 : 6)}) scale(1 ${share < 1 ? 1 : 0.45})`);
      leaf?.setAttribute("opacity", clamp(1 - (age - fallSeconds - ringSeconds) / 2, 0, clamp(age * 3)).toFixed(2));
      const open = clamp((age - fallSeconds) / ringSeconds);
      ring?.setAttribute("transform", `translate(${short(landing)} ${short(water)}) scale(${(0.05 + open * 1.6).toFixed(3)})`);
      ring?.setAttribute("opacity", open > 0 ? ((1 - open) * 0.9).toFixed(2) : "0");
    };
  },

  /** `lasts pause`: something that comes in spells, such as a burst of hail: `lasts` seconds, then `pause` quiet ones. */
  spell(element, clock) {
    const at = numbers(element);
    const [lasts, pause] = [at(0), at(1)];
    return () => {
      const share = clock.time % (lasts + pause);
      element.setAttribute("opacity", Math.min(ease(share / 1.2), 1 - ease((share - lasts) / 2)).toFixed(2));
    };
  },

  /** Rows of `x y half` down the middle of a stream: streaks (children) run along it and widen with it. */
  flow(element, clock) {
    const course = rows(element);
    const streaks = children(element).map((path, index, all) => ({ path, drop: index, share: index / all.length }));
    const along = (share: number) => {
      const place = clamp(share) * (course.length - 1);
      const index = Math.min(Math.floor(place), course.length - 2);
      const [x1 = 0, y1 = 0, half1 = 0] = course[index] ?? [];
      const [x2 = 0, y2 = 0, half2 = 0] = course[index + 1] ?? [];
      const part = place - index;
      return { x: x1 + (x2 - x1) * part, y: y1 + (y2 - y1) * part, half: half1 + (half2 - half1) * part };
    };
    return (seconds) => {
      for (const streak of streaks) {
        streak.share += seconds * (0.13 + hash(streak.drop) * 0.09);
        if (streak.share > 1) {
          streak.share = 0;
          streak.drop += 17;
        }
        const side = (hash(streak.drop + 3) - 0.5) * 1.6;
        const points = [0, 0.03, 0.06].map((step) => {
          const { x, y, half } = along(streak.share + step);
          return `${short(x + side * half + (noise(clock.time * 1.4 + step * 9, streak.drop) - 0.5) * half * 0.3)} ${short(y)}`;
        });
        streak.path.setAttribute("d", `M${points[0]}Q${points[1]} ${points[2]}`);
        streak.path.setAttribute("opacity", (Math.sin(Math.PI * streak.share) * 0.95).toFixed(2));
      }
    };
  },

  /**
   * `fromX fromY toX toY speed start`: crosses the scene, stays away for a while and comes again. Wheels inside
   * (`data-wheel="x y radius"`) roll exactly as far as it travels.
   */
  cross(element) {
    const at = numbers(element);
    const [fromX, fromY, toX, toY, speed] = [at(0), at(1), at(2), at(3), at(4) || 10];
    const length = Math.hypot(toX - fromX, toY - fromY);
    const wheels = [...element.querySelectorAll("[data-wheel]")].map((wheel) => ({ wheel, numbers: (wheel.getAttribute("data-wheel") ?? "").split(" ").map(Number) }));
    let travelled = at(5) * length - 4 * speed;
    return (seconds) => {
      travelled += seconds * speed;
      if (travelled > length + speed * 6) travelled = 0;
      const share = clamp(travelled / length);
      const x = fromX + (toX - fromX) * share;
      const y = fromY + (toY - fromY) * share;
      element.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
      for (const { wheel, numbers: [wheelX = 0, wheelY = 0, radius = 10] } of wheels) {
        wheel.setAttribute("transform", `rotate(${((Math.sign(toX - fromX) * share * length * 180) / (Math.PI * radius)).toFixed(1)} ${wheelX} ${wheelY})`);
      }
    };
  },

  /** `steps swing bob`: a horse on the move: `steps` a second, legs (`data-leg="x y phase"`) swinging from the shoulder. */
  stride(element, clock) {
    const at = numbers(element);
    const [steps, swing, bob] = [at(0), at(1), at(2)];
    const legs = [...element.querySelectorAll("[data-leg]")].map((leg) => ({ leg, numbers: (leg.getAttribute("data-leg") ?? "").split(" ").map(Number) }));
    return () => {
      const beat = clock.time * steps * Math.PI * 2;
      element.setAttribute("transform", `translate(0 ${(Math.sin(beat * 2) * bob).toFixed(2)}) rotate(${(Math.sin(beat) * bob * 0.6).toFixed(2)})`);
      for (const { leg, numbers: [x = 0, y = 0, phase = 0] } of legs) leg.setAttribute("transform", `rotate(${(Math.sin(beat + phase * Math.PI * 2) * swing).toFixed(1)} ${x} ${y})`);
    };
  },

  /** `x y length`: once in a while one star falls. The child is its trail, drawn from (0, 0) to the left and up. */
  meteor(element, clock) {
    const at = numbers(element);
    let next = 9;
    let began = -9;
    return () => {
      if (clock.live && clock.time > next) {
        began = clock.time;
        next = clock.time + 13 + hash(clock.time) * 14;
      }
      const share = (clock.time - began) / 1.1;
      element.setAttribute("transform", `translate(${short(at(0) + at(2) * share)} ${short(at(1) + at(2) * 0.55 * share)})`);
      element.setAttribute("opacity", share < 1 ? Math.sin(Math.PI * clamp(share)).toFixed(2) : "0");
    };
  },
} as const satisfies Record<string, Mover>;

export type MoverKind = keyof typeof movers;

const isMoverKind = (kind: string): kind is MoverKind => Object.hasOwn(movers, kind);

/** How long a scene runs before its first picture, so springs have settled and rain is falling. */
const secondsBeforeFirstPicture = 4;
const longestStep = 1 / 60;
/** The preparation is cut into this many pieces, so that it never holds up a slow device. */
const preparationSlices = 40;

export interface Scene {
  /** The only thing that moves the drawing. */
  readonly advance: (seconds: number) => void;
  /** Does the next piece of the work before the first picture. True once the drawing stands where its movement begins. */
  readonly prepare: () => boolean;
}

/** One drawing brought to life. Call `prepare` until it is done, then `advance` for every picture. */
export function createScene(svg: Element): Scene {
  const clock: SceneClock = { time: 0, wind: Number(svg.getAttribute("data-wind") ?? 1), live: false };
  const updates = [...svg.querySelectorAll("[data-move]")].flatMap((element) => {
    const kind = element.getAttribute("data-move") ?? "";
    return isMoverKind(kind) ? [movers[kind](element, clock)] : [];
  });
  function advance(seconds: number) {
    for (let left = seconds; left > 1e-6; left -= longestStep) {
      const step = Math.min(left, longestStep);
      clock.time += step;
      for (const update of updates) update(step);
    }
  }
  let prepared = 0;
  function prepare() {
    if (prepared < preparationSlices) {
      advance(secondsBeforeFirstPicture / preparationSlices);
      prepared += 1;
      clock.live = prepared === preparationSlices;
    }
    return clock.live;
  }
  return { advance, prepare };
}
