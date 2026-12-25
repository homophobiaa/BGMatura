import { backdrop, birds, circle, cloud, dayHouse, falling, fence, flower, grass, line, moving, oak, pine, place, poplar, repeat, revivalHouse, scatter, shape, type HouseColours } from "./kit.ts";
import type { SceneDrawing } from "./scenes.ts";

/** A village church with a bell tower, 150 wide and 200 high; its doorstep is at (x, y). */
const church = (x: number, y: number, scale: number, colours: HouseColours): string => place(x, y, scale, `${shape("M-16 0V-34A17 17 0 014-51V0Z", colours.wall)}${shape("M-20-38A20 20 0 014-58V-38Z", colours.roof)}
  ${shape("M0 0V-62H92V0Z", colours.wall)}${shape("M0 0V-9H92V0Z", colours.stone)}${repeat(4, (index) => shape(`M${8 + index * 21}-9V-34a7 7 0 0114 0V-9Z`, colours.beam) + shape(`M${10 + index * 21}-9V-34a5 5 0 0110 0V-9Z`, colours.glass))}
  ${shape("M-9-59L20-92H94V-59Z", colours.roof)}${line("M12-84H94M5-76H94M-2-68H94", colours.beam, 1.3, 0.6)}${shape("M36-88V-104H60V-88Z", colours.wall)}${shape("M33-103a15 15 0 0130 0Z", colours.roof)}${line("M48-118V-130M44-126H52", colours.roof, 2.4)}
  ${shape("M92 0V-134H128V0Z", colours.wall)}${shape("M92 0V-9H128V0Z", colours.stone)}${shape("M114 0V-134H128V0Z", colours.shade, 0.15)}${shape("M89-90H131V-85H89ZM89-137H131V-131H89Z", colours.beam)}
  ${shape("M100-92V-115a10 10 0 0120 0V-92Z", colours.glass)}${shape("M103-97q4.5-3 4.5-12a2.5 2.5 0 015 0q0 9 4.5 12Z", colours.beam)}${shape("M102 0V-22a8 8 0 0116 0V0Z", colours.beam)}
  ${shape("M84-134L110-178L136-134Z", colours.roof)}${shape("M110-178L136-134H116Z", colours.shade, 0.15)}${line("M110-178V-201M102-193H118", colours.roof, 3.6)}`);

/** An old humpbacked stone bridge with three arches, 320 wide. */
const bridge = (x: number, y: number, scale: number): string => place(x, y, scale, `<path fill-rule="evenodd" d="M-20 0C40-8 80-62 140-64C200-62 240-8 300 0V26H-20ZM96 26V6a44 44 0 0188 0V26ZM38 26V14a17 17 0 0134 0V26ZM208 26V14a17 17 0 0134 0V26Z" fill="#b99a90"/>${shape("M-20 0C40-8 80-62 140-64C200-62 240-8 300 0V-8C240-16 200-72 140-74C80-72 40-16-20-8Z", "#d9bda9")}
  ${line("M88-22H112M168-22H196M76-10H92M190-10H212M126-52H154M104-38H128M150-38H180M20 8H34M246 8H262M118-46v8M164-46v8M96-30v8M184-30v8", "#6f5560", 1.6, .55) + line("M94 8a46 46 0 0192 0", "#6f5560", 2.4, .7)}`);

/** Where the ground in front of the village lies. */
const frontGround = (x: number): number => 752 - 14 * Math.sin(x / 190 + 1.7);

function poppies(count: number, left: number, right: number, seed: number): string {
  const random = scatter(seed);
  return repeat(count, () => {
    const x = Math.round(left + random() * (right - left));
    return flower(x, Math.round(frontGround(x) + 12), Math.round(12 + random() * 18), "#2c6a5b", circle(0, 0, Number((3.4 + random() * 2).toFixed(1)), "#e4573d") + circle(0, 0, 1.3, "#2a1420"));
  });
}

/** The depth classes let the hills part as the home page scrolls (src/app/home.css). */
const depth = (name: "sun" | "clouds" | "mountains" | "hills" | "village", body: string): string => `<g class="scene-depth-${name}">${body}</g>`;

/**
 * The first screen of the site: a Bulgarian village at sunset, with its bridge, church and poppies. A phone sees only
 * the right end, so there the sun stands higher and whatever would lie outside the screen is not drawn.
 */
function village(phone: boolean): string {
  const [sunX, sunY, sunSize] = phone ? [1370, 215, 72] : [1060, 318, 92];
  const [cream, sand, rose] = [dayHouse("#fff1dd", "#b2434a"), dayHouse("#f3d6b8", "#a03744"), dayHouse("#fbdccb", "#8f2f40")];
  const [leafDark, leafLight, frontDark, frontLight] = ["#1f5350", "#33766c", "#0e3030", "#1a4c49"];
  const seen = (x: number) => !phone || x > 780;
  return `${backdrop(1440, 820, "#fbd3a6", "#f9b99a", "#ee8f8f")}
    ${depth("sun", `${circle(sunX, sunY, sunSize * 2.7, "#fff1cf", 0.14)}${circle(sunX, sunY, sunSize * 1.95, "#fff1cf", 0.22)}${circle(sunX, sunY, sunSize * 1.4, "#fff1cf", 0.3)}${circle(sunX, sunY, sunSize, "#fff4d8")}`)}
    ${depth("clouds", phone ? cloud(1040, 330, 1.25, "#ffe6cc", "#f3a694", 0.9, 2000) : `${cloud(720, 176, 1.25, "#ffe6cc", "#f3a694", 0.9, 2000)}${cloud(1190, 226, 1.05, "#ffe6cc", "#f0988c", 0.85, 2000)}${cloud(930, 108, 0.72, "#ffe9d2", "#f6b49c", 0.7, 2000)}`)}
    ${depth("mountains", `${shape("M0 520C70 498 110 452 168 440C214 432 236 404 286 390C322 382 346 408 388 412C442 414 470 366 522 344C566 326 600 338 648 320C704 304 742 344 792 372C846 400 900 420 962 412C1034 404 1080 372 1136 352C1190 334 1232 346 1290 372C1340 392 1392 372 1440 388V820H0Z", "#d98a92")}${shape("M286 390C300 430 262 460 280 520C230 500 214 470 168 440C214 432 236 404 286 390ZM648 320C660 372 618 404 640 470C590 440 566 400 522 344C566 326 600 338 648 320ZM1136 352C1150 398 1110 420 1128 480C1080 452 1040 430 962 412C1034 404 1080 372 1136 352Z", "#e7a19d", 0.55)}${shape("M286 390C322 382 346 408 388 412C400 450 380 480 404 530C350 520 300 500 280 520C262 460 300 430 286 390ZM648 320C704 304 742 344 792 372C800 410 780 440 810 490C750 470 690 440 640 470C618 404 660 372 648 320ZM1136 352C1190 334 1232 346 1290 372C1300 410 1286 440 1310 480C1250 470 1180 450 1128 480C1110 420 1150 398 1136 352Z", "#c5758a", 0.55)}
      ${shape("M0 540C260 470 520 500 760 470C1000 450 1220 470 1440 440V600H0Z", "#f6c0ac", 0.28)}`)}
    ${depth("hills", `${shape("M0 590C200 520 330 560 500 520C700 470 820 560 1000 530C1180 500 1300 460 1440 500V820H0Z", "#8d6f86")}${shape("M60 574C180 540 300 556 420 541L400 590C280 600 160 600 40 620ZM880 548C980 536 1080 512 1180 494L1240 560C1120 570 980 590 860 600Z", "#a08094")}${shape("M430 540C540 510 640 492 720 500L760 560C640 550 540 580 420 590Z", "#7c6079")}
      ${line("M80 588C200 560 300 572 404 560M66 604C200 580 300 588 402 574M900 566C1000 556 1100 530 1200 514M890 582C1000 574 1120 552 1220 536", "#7c6079", 2.4, 0.7)}${line("M450 556C560 530 640 512 728 516M446 572C560 548 640 532 742 536", "#94768c", 2.4, 0.7)}
      ${repeat(26, (index) => {
        const x = 40 + index * 56 + ((index * 37) % 30);
        return seen(x) ? pine(x, Math.round(562 - 22 * Math.sin(index / 3.2) - (index > 20 ? 34 : 0)), Number((0.26 + (index % 3) * 0.05).toFixed(2)), "#654c68", "#735876") : "";
      })}`)}
    ${depth("village", `${shape("M0 690C220 620 420 660 640 640C900 610 1100 690 1440 610V820H0Z", "#2f6b66")}${shape("M0 690C220 620 420 660 640 640C760 626 860 634 960 644C800 668 640 660 480 690C300 710 140 700 0 740Z", "#3b7d72")}
      ${shape("M1010 676C1140 676 1290 648 1440 624V676C1300 690 1150 712 1010 706Z", "#c9a45a")}${line("M1030 684C1150 684 1300 660 1440 638M1024 694C1160 696 1300 674 1440 652M1020 702C1160 706 1310 686 1440 666", "#a37f3e", 2.4, 0.75)}
      ${repeat(4, (index) => place(1180 + index * 74, 690 - index * 9, 0.8, shape("M-15 4C-15-20-6-30 0-32C6-30 15-20 15 4Z", "#e3bf70") + shape("M0-32C6-30 15-20 15 4H4C8-12 4-24 0-32Z", "#b98f49")))}
      ${phone ? "" : `${shape("M596 652C566 662 520 668 500 690C482 712 446 738 392 800H640C612 762 560 738 544 712C534 694 578 668 620 654Z", "#8fbfc0")}${moving("flow", "606 660 10;560 672 14;520 694 22;522 722 34;524 750 52;514 800 90", repeat(11, () => "<path/>"), ' fill="none" stroke="#e2f4ef" stroke-width="2.8" stroke-linecap="round"')}`}
      ${line("M700 654C740 672 830 672 900 660C960 654 1010 664 1080 676", "#e9c9a4", 7, 0.9)}
      ${oak(1262, 662, 1, leafDark, leafLight)}${phone ? "" : poplar(690, 656, 0.8, leafDark, leafLight)}${poplar(826, 654, 0.95, leafDark, leafLight)}${oak(944, 654, 0.85, leafDark, leafLight)}
      ${phone ? "" : revivalHouse(730, 658, 0.82, sand)}${revivalHouse(850, 652, 0.98, cream, true)}${church(982, 656, 1.06, dayHouse("#fbe6cf", "#8a2f42"))}${revivalHouse(1156, 672, 1.14, rose, true)}${revivalHouse(1296, 656, 0.94, cream)}${poplar(1404, 646, 1, leafDark, leafLight)}
      ${phone ? "" : fence(4, 640, 668, 16, "#6b4a3c")}${fence(2, 1120, 685, 16, "#6b4a3c")}${fence(2, 1262, 681, 16, "#6b4a3c")}
      ${phone ? "" : `${bridge(368, 694, 0.92)}${oak(300, 700, 1.15, leafDark, leafLight)}`}`)}
    ${shape("M0 770C300 710 520 780 800 750C1080 720 1240 780 1440 740V820H0Z", "#123b3b")}${shape("M0 786C300 738 520 800 800 772C1080 744 1240 800 1440 764V820H0Z", "#0f3233")}
    ${phone ? grass(54, 780, 1440, frontGround, "#1c5450", 7, 22) : grass(120, 0, 1440, frontGround, "#1c5450", 7, 22)}${phone ? "" : poppies(16, 200, 560, 21)}${poppies(20, 820, 1430, 33)}
    ${phone ? "" : `${poplar(56, 778, 1.35, frontDark, frontLight)}${poplar(128, 780, 1.7, frontDark, frontLight)}${oak(596, 782, 1.5, frontDark, frontLight)}${poplar(1376, 772, 1.45, frontDark, frontLight)}`}
    ${falling(phone ? 7 : 14, `${phone ? 960 : -20} 1460 610 800`, 26, 1, () => shape("M-6 0C-4-5 4-5 6 0C3 4-3 4-6 0Z", "#ee6a4c"))}
    ${birds(phone ? "1130 395 1560 250 1" : "812 322 1560 96 1", "#6b3a4a", 4)}`;
}

/**
 * Wide landscapes for whole pages. They show the right end when there is little room, so what matters stands there.
 * Parts with the classes `scene-sun` and `scene-warmth` answer to the page (src/app/notebook.css).
 */
export const wideScenes: Readonly<Record<string, SceneDrawing>> = {
  "wide-home": { wind: 1, size: [1440, 820], draw: () => village(false) },
  "wide-home-phone": { wind: 1, size: [1440, 820], draw: () => village(true) },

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
