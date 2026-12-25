import { backdrop, birds, circle, cloud, dayHouse, grass, line, oak, pine, place, poplar, repeat, revivalHouse, shape, type HouseColours } from "./kit.ts";
import type { SceneDrawing } from "./scenes.ts";

/** A village church with a bell tower, 150 wide and 200 high; its doorstep is at (x, y). */
const church = (x: number, y: number, scale: number, colours: HouseColours): string => place(x, y, scale, `${shape("M-16 0V-34A17 17 0 014-51V0Z", colours.wall)}${shape("M-20-38A20 20 0 014-58V-38Z", colours.roof)}
  ${shape("M0 0V-62H92V0Z", colours.wall)}${shape("M0 0V-9H92V0Z", colours.stone)}${repeat(4, (index) => shape(`M${8 + index * 21}-9V-34a7 7 0 0114 0V-9Z`, colours.beam) + shape(`M${10 + index * 21}-9V-34a5 5 0 0110 0V-9Z`, colours.glass))}
  ${shape("M-9-59L20-92H94V-59Z", colours.roof)}${line("M12-84H94M5-76H94M-2-68H94", colours.beam, 1.3, 0.6)}${shape("M36-88V-104H60V-88Z", colours.wall)}${shape("M33-103a15 15 0 0130 0Z", colours.roof)}${line("M48-118V-130M44-126H52", colours.roof, 2.4)}
  ${shape("M92 0V-134H128V0Z", colours.wall)}${shape("M92 0V-9H128V0Z", colours.stone)}${shape("M114 0V-134H128V0Z", colours.shade, 0.15)}${shape("M89-90H131V-85H89ZM89-137H131V-131H89Z", colours.beam)}
  ${shape("M100-92V-115a10 10 0 0120 0V-92Z", colours.glass)}${shape("M103-97q4.5-3 4.5-12a2.5 2.5 0 015 0q0 9 4.5 12Z", colours.beam)}${shape("M102 0V-22a8 8 0 0116 0V0Z", colours.beam)}
  ${shape("M84-134L110-178L136-134Z", colours.roof)}${shape("M110-178L136-134H116Z", colours.shade, 0.15)}${line("M110-178V-201M102-193H118", colours.roof, 3.6)}`);

/**
 * Wide landscapes for whole pages. They show the right end when there is little room, so what matters stands there.
 * Parts with the classes `scene-sun` and `scene-warmth` answer to the page (src/app/notebook.css).
 */
export const wideScenes: Readonly<Record<string, SceneDrawing>> = {
  // Above the questions: a valley before sunrise. The sun climbs with every right answer.
  "wide-practice": { wind: 0.8, size: [1440, 250], draw: () => `${backdrop(1440, 250, "#cbb8dc", "#f0b3a6")}<g class="scene-warmth" opacity="0">${shape("M0 0H1440V250H0Z", "#ffdc9c")}</g>
    <g class="scene-sun">${circle(1316, 176, 88, "#fff1cf", 0.22)}${circle(1316, 176, 66, "#fff1cf", 0.3)}${circle(1316, 176, 46, "#fff6e0")}</g>
    ${cloud(150, 92, 1, "#f4e4ea", "#d9a8b8", 0.85, 1800)}${cloud(1120, 70, 0.8, "#f4e4ea", "#d9a8b8", 0.8, 1800)}${birds("1090 104 1470 50 1", "#6b4a62", 3)}
    ${shape("M0 150C120 112 200 128 300 104C400 84 470 132 580 128C720 122 800 96 920 108C1040 120 1120 90 1230 98C1320 104 1390 130 1440 118V250H0Z", "#b591a6")}
    ${shape("M0 170C240 120 420 190 700 160C1000 130 1200 190 1440 140V250H0Z", "#8d6f86")}${line("M60 176C220 146 360 184 520 184M900 160C1040 150 1180 178 1330 168", "#a08094", 3, 0.8)}
    ${repeat(22, (index) => pine(20 + index * 66 + ((index * 31) % 34), Math.round(172 + 10 * Math.sin(index / 2)), Number((0.2 + (index % 3) * 0.04).toFixed(2)), "#6d536f", "#7d617d"))}
    ${shape("M0 215C300 160 620 230 900 200C1140 180 1300 220 1440 200V250H0Z", "#2f6b66")}
    ${revivalHouse(150, 204, 0.5, dayHouse("#f3d6b8", "#8f2f40"))}${revivalHouse(214, 204, 0.56, dayHouse("#fff1dd", "#b2434a"), true)}${revivalHouse(1186, 208, 0.5, dayHouse("#f3d6b8", "#8f2f40"), true)}${revivalHouse(1256, 209, 0.56, dayHouse("#fff1dd", "#b2434a"))}
    ${church(1092, 207, 0.5, dayHouse("#fbe6cf", "#8a2f42"))}${[96, 290, 960, 1240, 1376].map((x) => poplar(x, 213, 0.5, "#1f5350", "#33766c")).join("")}${[128, 330, 1064, 1330].map((x) => oak(x, 213, 0.5, "#1f5350", "#33766c")).join("")}
    ${grass(80, 0, 1440, (x) => 214 + 6 * Math.sin(x / 150), "#3f8579", 13, 12)}` },
};
