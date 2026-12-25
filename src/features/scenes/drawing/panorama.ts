import { scatter, sceneHeight } from "./kit.ts";

/**
 * How far a work's scene continues to the left of its frame, for the head of its page. The scene itself stays
 * at the right end, so the title has quiet land and sky to stand on.
 */
export const panoramaRoom = 1140;

/** An edge that goes on to the left: from its height and slope at the frame, in low waves. */
function wavyEdge(edgeY: number, slope: number, seed: number): string {
  const random = scatter(seed);
  // Far hills stand higher in the picture and roll more than the ground close by.
  const roll = edgeY < 240 ? 34 : edgeY < 320 ? 20 : 9;
  let x = 0;
  let y = edgeY;
  let tangent = Math.max(-0.5, Math.min(0.5, slope));
  let rising = random() < 0.5;
  let path = "";
  while (x > -panoramaRoom) {
    const nextX = Math.round(x - 170 - random() * 190);
    const nextY = Math.round(edgeY + (rising ? -1 : 1) * roll * (0.35 + random() * 0.65));
    const reach = (x - nextX) * 0.42;
    path += `C${(x - reach).toFixed(0)} ${(y - tangent * reach).toFixed(0)} ${(nextX + reach).toFixed(0)} ${nextY} ${nextX} ${nextY}`;
    [x, y, tangent, rising] = [nextX, nextY, 0, !rising];
  }
  return path;
}

/** What stands to the left of one top-level shape, or an empty string when it does not reach across the frame. */
function continuedShape(tag: string, index: number): string {
  const path = / d="([^"]+)"/u.exec(tag)?.[1];
  if (!path) return "";
  const withPath = (left: string) => tag.replace(path, left);
  const seed = index * 97 + 7;

  if (tag.includes('fill="none"')) {
    // Straight lines across a wall or a floor.
    const lines = [...path.matchAll(/M0 ([\d.]+)H300/gu)].map(([, y]) => `M${-panoramaRoom} ${y}H0`).join("");
    return lines ? withPath(lines) : "";
  }
  const flat = /^M0 ([\d.]+)H300V([\d.]+)H0Z$/u.exec(path);
  if (flat) return withPath(`M${-panoramaRoom} ${flat[1]}H1V${flat[2]}H${-panoramaRoom}Z`);

  // Land goes down to the bottom of the picture, so that no gap shows where the next hill dips.
  const land = /^M0 ([\d.]+)C([\d.]+) ([\d.]+).*(?:300 [\d.]+V[\d.]+|V?430)H0Z$/u.exec(path);
  if (land) {
    const [edgeY, controlX, controlY] = [Number(land[1]), Number(land[2]), Number(land[3])];
    return withPath(`M1 ${edgeY}${wavyEdge(edgeY, (controlY - edgeY) / Math.max(1, controlX), Math.round(edgeY * 31) + seed)}V${sceneHeight}H1Z`);
  }
  // A band across the frame, such as a storm cloud: its lower edge waves.
  const band = /^M0 ([\d.]+)[CH].*\b300[ V].* 0 ([\d.]+)Z$/u.exec(path);
  return band ? withPath(`M1 ${band[1]}V${band[2]}${wavyEdge(Number(band[2]), 0, seed)}V${band[1]}Z`) : "";
}

/** The weather on: more sky, clouds, rain and snow. Things that belong to one place stay in the frame. */
function continuedMover(element: string, index: number): { left: string; element: string } {
  const [, kind = "", numbers = ""] = /^<\w+ data-move="(\w+)" data-with="([^"]*)"/u.exec(element) ?? [];
  const values = numbers.split(" ");
  const withNumbers = (next: readonly (string | number)[]) => element.replace(`data-with="${numbers}"`, `data-with="${next.join(" ")}"`);
  if (kind === "stars") {
    // Lights near the ground belong to a village or to water.
    const highest = Math.min(...[...element.matchAll(/cy="([\d.]+)"/gu)].map(([, y]) => Number(y)));
    if (highest > 120) return { left: "", element };
    // Mirrored each time, so the same stars are hard to find again.
    return { element, left: [0, 1, 2, 3].map((part) => `<g transform="translate(${part % 2 === 0 ? -300 * part : -300 * (part + 1)} 0) scale(${part % 2 === 0 ? -1 : 1} 1)">${element}</g>`).join("") };
  }
  if (kind === "cloud") {
    // It now drifts across the whole width, with one or two more behind it.
    const [x = 0, speed = 0] = values.map(Number);
    const copy = (left: number, up: number) => `<g transform="translate(${-left} ${-up})">${withNumbers([x + panoramaRoom - left, speed, panoramaRoom + 720])}</g>`;
    return { element: withNumbers([x + panoramaRoom, speed, panoramaRoom + 720]), left: copy(430 + index * 23, 12) + (index % 2 === 0 ? copy(850 + index * 17, -8) : "") };
  }
  if (kind === "waves") {
    const [y = "", height = "", speed = "", bottom = ""] = values;
    return { left: "", element: `<g transform="translate(${-panoramaRoom} 0)">${withNumbers([y, height, speed, bottom, panoramaRoom + 300])}</g>` };
  }
  if (kind === "rain") {
    const [count = "", , right = "", ground = ""] = values;
    return { left: "", element: withNumbers([Number(count) * 3, -panoramaRoom, right, ground]) };
  }
  if (kind === "fall" && Number(values[0]) <= 0 && Number(values[1]) >= 300) {
    const body = /^<g[^>]*>(.*)<\/g>$/su.exec(element)?.[1] ?? "";
    return { left: "", element: withNumbers([-panoramaRoom, ...values.slice(1)]).replace(body, body.repeat(3)) };
  }
  return { left: "", element };
}

/** The elements directly inside the drawing. */
function topLevel(body: string): string[] {
  const elements: string[] = [];
  let depth = 0;
  let start = 0;
  for (const { 0: tag, index } of body.matchAll(/<[^>]+>/gu)) {
    if (depth === 0) start = index;
    if (tag.startsWith("</")) depth -= 1;
    else if (!tag.endsWith("/>")) depth += 1;
    if (depth === 0) elements.push(body.slice(start, index + tag.length));
  }
  return elements;
}

/** The body of a scene, continued to the left. */
export function panorama(body: string): string {
  return topLevel(body).map((element, index) => {
    if (element.startsWith("<path") && !element.includes("data-move")) return continuedShape(element, index) + element;
    const continued = continuedMover(element, index);
    return continued.left + continued.element;
  }).join("");
}
