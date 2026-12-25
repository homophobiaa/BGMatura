import { poemScenes } from "./poem-scenes.ts";
import { proseScenes } from "./prose-scenes.ts";
import { themeScenes } from "./theme-scenes.ts";

export interface SceneDrawing {
  /** How hard the wind blows: about 0.3 for a still lake, 1 usual, 1.5 for a storm. */
  readonly wind: number;
  /** The SVG inside a 300 × 430 frame. */
  readonly draw: () => string;
}

const scenes: Readonly<Record<string, SceneDrawing>> = { ...proseScenes, ...poemScenes, ...themeScenes };

export const sceneNames: readonly string[] = Object.keys(scenes);

/** The whole drawing as SVG text, with every moving part where its movement begins. */
export function sceneSvg(name: string): string {
  const scene = scenes[name];
  if (!scene) throw new Error(`There is no scene called "${name}".`);
  const body = scene.draw().replaceAll("§", `${name}-`).replace(/\n\s*/gu, "");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 430" preserveAspectRatio="xMidYMid slice" data-wind="${scene.wind}">${body}</svg>`;
}
