import { panorama, panoramaRoom } from "./panorama.ts";
import { poemScenes } from "./poem-scenes.ts";
import { proseScenes } from "./prose-scenes.ts";
import { sceneHeight, sceneWidth } from "./kit.ts";
import { themeScenes } from "./theme-scenes.ts";
import { wideScenes } from "./wide-scenes.ts";

export interface SceneDrawing {
  /** How hard the wind blows: about 0.3 for a still lake, 1 usual, 1.5 for a storm. */
  readonly wind: number;
  /** Width and height; 300 × 430 when not given. */
  readonly size?: readonly [number, number];
  /** The SVG inside that frame. */
  readonly draw: () => string;
}

const scenes: Readonly<Record<string, SceneDrawing>> = { ...proseScenes, ...poemScenes, ...themeScenes, ...wideScenes };

/** A scene of a work or a theme continued to the left, for the head of its page, is called `panorama-<name>`. */
const panoramaPrefix = "panorama-";

export const sceneNames: readonly string[] = [
  ...Object.keys(scenes),
  ...Object.keys(scenes).filter((name) => !(name in wideScenes)).map((name) => panoramaPrefix + name),
];

/** The whole drawing as SVG text, with every moving part where its movement begins. */
export function sceneSvg(name: string): string {
  const isPanorama = name.startsWith(panoramaPrefix);
  const scene = scenes[isPanorama ? name.slice(panoramaPrefix.length) : name];
  if (!scene) throw new Error(`There is no scene called "${name}".`);
  const frame = scene.draw().replaceAll("§", `${name}-`).replace(/\n\s*/gu, "");
  const body = isPanorama ? panorama(frame) : frame;
  const [width, height] = scene.size ?? [isPanorama ? panoramaRoom + sceneWidth : sceneWidth, sceneHeight];
  // A wide landscape keeps its right end and its ground when the space is smaller.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${isPanorama ? -panoramaRoom : 0} 0 ${width} ${height}" preserveAspectRatio="${scene.size || isPanorama ? "xMaxYMax" : "xMidYMid"} slice" data-wind="${scene.wind}">${body}</svg>`;
}
