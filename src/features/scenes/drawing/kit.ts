/**
 * The shared pieces every scene is drawn from (DESIGN.md section 11): flat shapes in two or three tones, thin
 * detail lines, gradients only in skies and smoke. A scene is 300 × 430. Everything returns SVG text; `§`
 * before an id is replaced with the scene's own name, so two scenes on one page never share a gradient.
 */
export const sceneWidth = 300;
export const sceneHeight = 430;

export const place = (x: number, y: number, scale: number, body: string): string => `<g transform="translate(${x} ${y}) scale(${scale})">${body}</g>`;
export const repeat = (count: number, draw: (index: number) => string): string => Array.from({ length: count }, (_, index) => draw(index)).join("");
/** Repeatable scatter: the same drawing every time. */
export function scatter(seed: number): () => number {
  let state = seed;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}
export const shape = (path: string, fill: string, opacity = 1): string => `<path d="${path}" fill="${fill}"${opacity === 1 ? "" : ` opacity="${opacity}"`}/>`;
export const line = (path: string, colour: string, width = 2, opacity = 1): string => `<path d="${path}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${opacity === 1 ? "" : ` opacity="${opacity}"`}/>`;
export const circle = (x: number, y: number, radius: number, fill: string, opacity = 1): string => `<circle cx="${x}" cy="${y}" r="${radius}" fill="${fill}"${opacity === 1 ? "" : ` opacity="${opacity}"`}/>`;
/** Wraps a part so that it moves: see motion/movers.ts for the kinds and their numbers. */
export const moving = (kind: string, numbers: string, body: string, attributes = ""): string => `<g data-move="${kind}" data-with="${numbers}"${attributes}>${body}</g>`;

/** The sky behind a drawing of any size, from the top colour down. */
export const backdrop = (width: number, height: number, ...colours: string[]): string => `<defs><linearGradient id="§sky" x1="0" y1="0" x2="0" y2="1">${colours.map((colour, index) => `<stop offset="${index / (colours.length - 1)}" stop-color="${colour}"/>`).join("")}</linearGradient></defs><path d="M0 0H${width}V${height}H0Z" fill="url(#§sky)"/>`;
export const sky = (...colours: string[]): string => backdrop(sceneWidth, sceneHeight, ...colours);

/** A disc with two soft rings of light around it. */
export const glow = (x: number, y: number, radius: number, light: string, disc = light): string => `${circle(x, y, radius * 2.1, light, 0.09)}${circle(x, y, radius * 1.5, light, 0.14)}${circle(x, y, radius, disc)}`;

export function stars(count: number, seed: number, height: number, colour = "#fff3d6"): string {
  const random = scatter(seed);
  return moving("stars", "0", repeat(count, () => circle(Math.round(random() * 300), Math.round(random() * height), Number((0.8 + random() * 1.7).toFixed(1)), colour, Number((0.35 + random() * 0.6).toFixed(2)))));
}

/** `room`: how far it drifts before it comes round again. */
export const cloud = (x: number, y: number, scale: number, top: string, under: string, opacity = 0.9, room = 720): string => moving("cloud", `${x} ${(5.5 * scale).toFixed(1)} ${room}`, place(x, y, scale, `<g opacity="${opacity}">${shape("M0 0C-4-14 18-24 32-16C40-38 78-40 88-20C104-32 134-22 132-6C150-8 160 0 156 6H-6Z", top)}${shape("M-6 6C20-2 50 4 74-2C100-8 130 2 156 6C130 12 20 12-6 6Z", under)}</g>`));

export const birds = (route: string, colour: string, count = 3): string => `<g data-move="birds" data-with="${route}" fill="none" stroke="${colour}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${repeat(count, () => "<path/>")}</g>`;
export const glint = (rows: string, colour: string, width = 3, opacity = 0.7): string => `<path data-move="glint" data-with="${rows}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" opacity="${opacity}"/>`;
export const waves = (y: number, height: number, speed: number, bottom: number, fill: string): string => `<path data-move="waves" data-with="${y} ${height} ${speed} ${bottom}" fill="${fill}"/>`;

export function smoke(x: number, y: number, scale = 0.6, colour = "#fff"): string {
  const id = `§smoke${Math.round(x)}-${Math.round(y)}`;
  return `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${y}" x2="0" y2="${y - 82 * scale}"><stop offset="0" stop-color="${colour}" stop-opacity=".6"/><stop offset=".5" stop-color="${colour}" stop-opacity=".36"/><stop offset="1" stop-color="${colour}" stop-opacity="0"/></linearGradient></defs><path data-move="smoke" data-with="${x} ${y} ${scale}" fill="url(#${id})"/>`;
}

/* ---------- Plants ---------- */

export const poplar = (x: number, y: number, scale: number, dark: string, light: string): string => place(x, y, scale, moving("tree", `${x * 3} ${scale} 0`, `${shape("M-3 0L-3-22L3-22L3 0Z", dark)}${shape("M0-12C-24-18-20-72 0-104C20-72 24-18 0-12Z", dark)}${shape("M0-14C-18-22-15-68-1-98C2-70-8-40 0-14Z", light)}`));
export const oak = (x: number, y: number, scale: number, dark: string, light: string): string => place(x, y, scale, moving("tree", `${x * 3} ${scale} 1`, `<path d="M-4 0L-2-28L-12-40M3 0L2-28L12-42" stroke="${dark}" stroke-width="5" fill="none"/>${shape("M-30-36C-44-44-36-66-22-64C-20-84 8-90 16-74C34-78 42-54 30-42C28-28-20-24-30-36Z", dark)}${shape("M-26-44C-32-54-22-62-14-58C-12-74 6-78 11-68C2-66-2-60-4-52C-12-54-20-52-26-44Z", light)}`));
export const pine = (x: number, y: number, scale: number, dark: string, light: string): string => place(x, y, scale, `${shape("M-3 0V-14H3V0Z", dark)}${shape("M0-110L16-78H9L24-48H14L30-12H-30L-14-48H-24L-9-78H-16Z", dark)}${shape("M0-110L-16-78H-9L-24-48H-14L-30-12H-12L-6-46H-10L-3-76H-6Z", light)}`);
/** A bare tree that bends as one. */
export const bareTree = (x: number, y: number, scale: number, colour: string): string => place(x, y, scale, moving("tree", `${x * 3} ${scale} 1 100`, `<path d="M0 0C2-38-6-60 0-94M0-46L-22-72M0-58L22-86M-2-74L-14-94M1-34L13-54M-12-60L-24-58M12-73L24-70" fill="none" stroke="${colour}" stroke-width="4.5" stroke-linecap="round"/>`));

/** Blades along a line: `surface(x)` is the height of the ground there. */
export function grass(count: number, left: number, right: number, surface: (x: number) => number, colour: string, seed: number, height = 16): string {
  const random = scatter(seed);
  const blades = Array.from({ length: count }, () => {
    const x = left + random() * (right - left);
    return `${x.toFixed(0)} ${(surface(x) + 4).toFixed(0)} ${(height * (0.5 + random())).toFixed(0)} ${(random() * 6 - 3).toFixed(1)} ${(random() * 10 - 5).toFixed(1)}`;
  });
  return `<path data-move="grass" data-with="${blades.join(";")}" fill="none" stroke="${colour}" stroke-width="2" stroke-linecap="round"/>`;
}
/** One flower; `head` is drawn around (0, 0), the top of the stem. */
export const flower = (x: number, y: number, height: number, stem: string, head: string): string => moving("flower", `${x} ${y} ${height}`, `<path fill="none" stroke="${stem}" stroke-width="2" stroke-linecap="round"/><g>${place(x, y - height, 1, head)}</g>`);

/** Many small leaves gathered along a branch, as one shape. `branch` is a list of `x y` points. */
export function leaves(count: number, branch: readonly (readonly [number, number])[], spread: number, size: number, colour: string, seed: number): string {
  const random = scatter(seed);
  return shape(repeat(count, () => {
    const along = random() * (branch.length - 1.001);
    const [from = [0, 0], to = [0, 0]] = [branch[Math.floor(along)], branch[Math.floor(along) + 1]];
    const x = from[0] + (to[0] - from[0]) * (along % 1) + (random() - 0.5) * spread;
    const y = from[1] + (to[1] - from[1]) * (along % 1) + (random() - 0.35) * spread * 0.8;
    const [tipX, tipY] = [(random() - 0.5) * size * 1.6, size * (0.7 + random() * 0.5)];
    const point = (offsetX: number, offsetY: number) => `${(x + offsetX).toFixed(0)} ${(y + offsetY).toFixed(0)}`;
    // Absolute points only, so that a moving tree can carry its leaves along.
    return `M${point(0, 0)}Q${point(tipX / 2 + size * 0.42, tipY * 0.4)} ${point(tipX, tipY)}Q${point(tipX / 2 - size * 0.42, tipY * 0.4)} ${point(0, 0)}Z`;
  }), colour);
}

/* ---------- People and animals, kept as simple as the houses ---------- */

/** A standing figure 64 high, feet at (x, y). */
export const person = (x: number, y: number, scale: number, coat: string, skin: string, hair: string, more = ""): string => place(x, y, scale, `${shape("M-12 0C-13-24-13-42-4-47H4C13-42 13-24 12 0Z", coat)}${circle(0, -54, 7.5, skin)}${shape("M-8.5-53C-10-66 10-66 8.5-53C4-58-4-58-8.5-53Z", hair)}${more}`);

/** A horse facing right, about 90 long, hooves at y = 0. `swing` 14 is a walk, 34 a gallop. */
export const horse = (colour: string, steps: number, swing: number, rider = ""): string => {
  const leg = (x: number, phase: number, back: boolean) => `<g data-leg="${x} -38 ${phase}">${shape(back ? `M${x - 6}-42C${x - 7}-28 ${x - 1}-22 ${x - 4}-14L${x - 3} 0H${x + 3}L${x + 1}-14C${x + 4}-24 ${x + 6}-30 ${x + 6}-42Z` : `M${x - 5}-42L${x - 2}-18L${x - 3} 0H${x + 3}L${x + 2}-18L${x + 5}-42Z`, colour)}</g>`;
  return moving("stride", `${steps} ${swing} ${swing > 20 ? 1.6 : 0.5}`, `${leg(-25, 0.5, true)}${leg(22, 0.12, false)}${shape("M-34-52C-34-64-18-64 0-61C12-60 20-63 26-68L36-79L39-86L42-80L56-69C58-64 53-61 49-63L41-65C39-56 35-48 28-42C14-34-18-34-28-40C-33-43-34-48-34-52Z", colour)}${shape("M20-64C20-74 29-83 38-84L35-76C33-68 28-63 20-60Z", colour)}${shape(swing > 20 ? "M-32-58C-46-66-56-58-66-62C-58-50-44-48-33-50Z" : "M-32-58C-42-56-42-38-46-24C-38-32-32-42-32-50Z", colour)}${leg(-19, 0, true)}${leg(16, 0.62, false)}${rider}`);
};

/* ---------- Buildings ---------- */

export interface HouseColours {
  readonly wall: string;
  readonly roof: string;
  readonly beam: string;
  readonly stone: string;
  /** Lit or dark window glass. */
  readonly glass: string;
  /** A dark tone laid thinly over the side away from the light. */
  readonly shade: string;
}
export const dayHouse = (wall: string, roof: string): HouseColours => ({ wall, roof, beam: "#6b3f35", stone: "#c9b2a0", glass: "#ffdc93", shade: "#5a1f33" });
export const nightHouse = (wall: string, roof: string): HouseColours => ({ wall, roof, beam: "#2a1b38", stone: "#594063", glass: "#ffd27d", shade: "#120b20" });

const pane = (x: number, y: number, width: number, height: number, colours: HouseColours): string => `${shape(`M${x - 1.5} ${y - 1.5}h${width + 3}v${height + 3}h${-width - 3}Z`, colours.beam)}<path class="pane" d="M${x} ${y}h${width}v${height}h${-width}Z" fill="${colours.glass}"/>${line(`M${x + width / 2} ${y}v${height}M${x} ${y + height * 0.42}h${width}`, colours.beam, 1.3)}`;

/** A Revival-period house, 100 wide and 126 high: stone base, upper floor leaning out on struts, tiled roof. */
export const revivalHouse = (x: number, y: number, scale: number, colours: HouseColours, withSmoke = false): string => `${place(x, y, scale, `${shape("M0 0V-48H70V0Z", colours.wall)}${shape("M0 0V-19H70V0Z", colours.stone)}
  ${line("M2-12H20M26-12H29M46-12H68M8-6H29M46-6H60M12-19v7M54-19v7M18-12v6M62-12v6", colours.beam, 1.1, 0.45)}${shape("M30 0V-22a7.5 7.5 0 0115 0V0Z", colours.beam)}
  ${pane(8, -39, 10, 13, colours)}${pane(53, -39, 10, 13, colours)}${line("M0-34L-7-46M12-46L4-34M70-34L77-46M58-46L66-34", colours.beam, 2.4)}
  ${shape("M-9-48H79V-90H-9Z", colours.wall)}${shape("M-10-50H80V-45H-10Z", colours.beam)}${line("M-8-89V-50M78-89V-50M21-88V-50M49-88V-50", colours.beam, 2.2, 0.85)}
  ${pane(0, -80, 14, 20, colours)}${pane(28, -80, 14, 20, colours)}${pane(56, -80, 14, 20, colours)}${shape("M54-48H79V-90H54ZM48 0V-45H70V0Z", colours.shade, 0.15)}
  ${shape("M54-98V-126H64V-98Z", colours.stone)}${shape("M52-129H66V-124H52Z", colours.beam)}${shape("M-20-86L6-116H64L90-86Z", colours.roof)}${shape("M46-116H64L90-86H56Z", colours.shade, 0.15)}
  ${line("M2-110H69M-4-103H75M-11-95H82", colours.beam, 1.3, 0.6)}${shape("M-20-86H90V-82H-20Z", colours.beam)}`)}${withSmoke ? smoke(x + 59 * scale, y - 128 * scale, scale) : ""}`;

/** A low village house, 100 wide and 86 high, roofed with tiles or straw. */
export const cottage = (x: number, y: number, scale: number, colours: HouseColours, straw = false): string => place(x, y, scale, `${shape("M0 0V-46H74V0Z", colours.wall)}${shape("M50 0V-46H74V0Z", colours.shade, 0.15)}${shape(straw ? "M-14-40C6-70 28-84 37-86C46-84 68-70 88-40Z" : "M-13-43L13-78H59L87-43Z", colours.roof)}
  ${line(straw ? "M4-46L36-82M22-44L38-82M54-44L40-82M72-46L42-82" : "M7-70H64M0-61H71M-7-52H79", colours.beam, 1.8, 0.55)}${shape("M28 0V-27H44V0Z", colours.beam)}${pane(54, -32, 11, 13, colours)}${pane(9, -32, 11, 13, colours)}`);

export const fence = (posts: number, x: number, y: number, step: number, colour: string, height = 16): string => line(`${repeat(posts, (index) => `M${x + index * step} ${y}V${y - height}`)}M${x - 3} ${y - height * 0.7}H${x + (posts - 1) * step + 3}M${x - 3} ${y - height * 0.35}H${x + (posts - 1) * step + 3}`, colour, 2.4);

/* ---------- Light ---------- */

/** A flame whose foot is at (x, y), `height` high, with its glow. */
export function flame(x: number, y: number, height: number, glowRadius: number, outer = "#ffb84f", inner = "#fff0bd", light = "#ffd38a"): string {
  const [w, h] = [height * 0.3, height];
  const drop = (width: number, tall: number) => `M${x} ${(y - tall).toFixed(1)}C${(x + width).toFixed(1)} ${(y - tall * 0.5).toFixed(1)} ${(x + width * 0.85).toFixed(1)} ${(y - tall * 0.08).toFixed(1)} ${x} ${y}C${(x - width * 0.85).toFixed(1)} ${(y - tall * 0.08).toFixed(1)} ${(x - width).toFixed(1)} ${(y - tall * 0.5).toFixed(1)} ${x} ${(y - tall).toFixed(1)}Z`;
  return moving("flame", `${x} ${y} ${height}`, `${[1, 0.72, 0.46].map((share, index) => circle(x, y - height * 0.35, Math.round(glowRadius * share), light, Number((0.1 + index * 0.07).toFixed(2)))).join("")}${shape(drop(w, h), outer)}${shape(drop(w * 0.55, h * 0.64), inner)}`);
}

export const rain = (ground: number, colour = "#fff", count = 58): string => `<g data-move="rain" data-with="${count} 0 300 ${ground}" fill="none" stroke="${colour}" stroke-linecap="round"><path stroke-width="1.4" opacity=".38"/><path stroke-width="2.1" opacity=".62"/><path stroke-width="1.5" opacity=".7"/></g>`;
/** Snow, leaves or petals: `bit(index)` is drawn around (0, 0). */
export const falling = (count: number, area: string, speed: number, tumble: 0 | 1, bit: (index: number) => string): string => moving("fall", `${area} ${speed} ${tumble}`, repeat(count, (index) => `<g>${bit(index)}</g>`));
export const snow = (count: number, colour = "#fff", bottom = 430): string => falling(count, `-20 320 -20 ${bottom}`, 26, 0, (index) => circle(0, 0, Number((1.3 + ((index * 7) % 5) * 0.45).toFixed(2)), colour, 0.9));
