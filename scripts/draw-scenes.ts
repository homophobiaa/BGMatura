/** Writes the pictures of the works and themes to public/scenes. Run it after changing a drawing: npm run scenes:draw */
import { mkdir, writeFile } from "node:fs/promises";

import { sceneNames } from "../src/features/scenes/drawing/scenes.ts";
import { stillScene } from "../src/features/scenes/still-scene.ts";

await mkdir("public/scenes", { recursive: true });
await Promise.all(sceneNames.map((name) => writeFile(`public/scenes/${name}.svg`, stillScene(name))));
console.log(`Drew ${sceneNames.length} scenes in public/scenes.`);
