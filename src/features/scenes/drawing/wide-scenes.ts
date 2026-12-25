import { backdrop, bareTree, birds, circle, cloud, dayHouse, falling, fence, flower, grass, line, moving, oak, person, pine, place, poplar, repeat, revivalHouse, scatter, shape, type HouseColours } from "./kit.ts";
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

/** A village school, 220 wide and 150 high: two rows of windows, a bell over the door and a flag. */
const school = (x: number, y: number, scale: number, colours: HouseColours): string => {
  const window = (left: number, top: number) => shape(`M${left - 2} ${top - 2}h20v28h-20Z`, colours.beam) + shape(`M${left} ${top}h16v24h-16Z`, colours.glass) + line(`M${left + 8} ${top}v24M${left} ${top + 10}h16`, colours.beam, 1.4);
  return place(x, y, scale, `${shape("M0 0V-92H220V0Z", colours.wall)}${shape("M0 0V-12H220V0Z", colours.stone)}${shape("M176-92H220V0H176Z", colours.shade, 0.13)}
    ${shape("M-12-88L18-122H202L232-88Z", colours.roof)}${line("M14-116H206M7-108H213M0-99H220", colours.beam, 1.4, 0.55)}
    ${shape("M78 0V-112L110-138L142-112V0Z", colours.wall)}${shape("M70-108L110-143L150-108L145-103L110-133L75-103Z", colours.roof)}${shape("M101-107a9 9 0 0118 0v10h-18Z", colours.beam)}
    ${moving("sway", "110 -112 26 4", shape("M104-100C107-102 106-109 110-110C114-109 113-102 116-100Z", "#f2c14e") + circle(110, -99, 1.9, "#f2c14e"))}
    ${[10, 34, 58, 146, 170, 194].map((left) => window(left - 4, -82) + window(left - 4, -44)).join("")}${window(102, -82)}
    ${shape("M96-8V-36a14 14 0 0128 0V-8Z", colours.beam)}${line("M110-49V-8", colours.wall, 1.4, 0.6)}${shape("M88-8H132V-4H88ZM84-4H136V0H84Z", "#d9c4b0")}
    ${line("M150-108V-166", colours.beam, 2.4)}${moving("sway", "150 -164 7 5", shape("M150-166C158-169 166-162 176-165V-158C166-155 158-162 150-159Z", "#ffffff") + shape("M150-159C158-162 166-155 176-158V-151C166-148 158-155 150-152Z", "#3f8f5f") + shape("M150-152C158-155 166-148 176-151V-144C166-141 158-148 150-145Z", "#d2483f"))}`);
};

/** Letters drawn with a pen, 24 high around (0, 0), so that no font is needed. */
const penLetters = { "А": "M-9 12L0-12L9 12M-5.5 4H5.5", "Ъ": "M-11-12H-4V12H3A6.5 6.5 0 003-1H-4", "Я": "M8 12V-12H1A6.5 6.5 0 001 1H8M1 1L-8 12" } as const;

/** A child in a meadow flying a kite with a letter. The kite, its string and its tail all answer the same wind. */
function kite(letter: keyof typeof penLetters, childX: number, childY: number, x: number, y: number, size: number, colours: readonly [string, string], coat: string): string {
  const [handX, handY] = [childX + 15, childY - 42];
  const half = 34 * size;
  const tail = (from: number) => `M0 ${from}C${10 * size} ${from + 14 * size} ${-12 * size} ${from + 28 * size} ${2 * size} ${from + 44 * size}`;
  const bow = (left: number, top: number) => shape(`M${left} ${top}L${left - 7 * size} ${top - 4 * size}V${top + 4 * size}ZM${left} ${top}L${left + 7 * size} ${top - 4 * size}V${top + 4 * size}Z`, colours[1]);
  return `${person(childX, childY, 0.72, coat, "#f3c9a5", "#4a2c2a", line("M8-40L20-56", coat, 6))}
    ${moving("sway", `${handX} ${handY} 9 1.5`, `${line(`M${handX} ${handY}Q${(handX * 0.35 + x * 0.65).toFixed(0)} ${(handY * 0.62 + y * 0.38).toFixed(0)} ${x} ${y}`, "#fff8ec", 1.5, 0.9)}
      ${moving("sway", `${x} ${y} 22 2.6`, `<g transform="translate(${x} ${y}) rotate(12)">${moving("sway", `0 ${(half * 1.25).toFixed(0)} 38 3.4`, line(tail(half * 1.25), "#fff8ec", 2) + bow(1.5 * size, half * 1.25 + 14 * size) + bow(-2 * size, half * 1.25 + 28 * size) + bow(2 * size, half * 1.25 + 44 * size))}
        ${shape(`M0 ${-half}L${half * 0.8} 0L0 ${half * 1.25}L${-half * 0.8} 0Z`, colours[0])}${shape(`M0 ${-half}L${half * 0.8} 0L0 ${half * 1.25}Z`, colours[1], 0.45)}${line(`M0 ${-half}V${half * 1.25}M${-half * 0.8} 0H${half * 0.8}`, "#fff8ec", 1.2, 0.45)}
        <g transform="translate(0 ${half * 0.05}) scale(${size * 0.95})">${line(penLetters[letter], "#fff8ec", 5.5)}</g></g>`)}`)}`;
}

/** A Revival-period clock tower, 70 wide and 250 high: stone below, a wooden bell floor, a pointed roof. Half past eight. */
const clockTower = (x: number, y: number, scale: number, colours: HouseColours): string => place(x, y, scale, `${shape("M-32 0L-28-150H28L32 0Z", colours.stone)}${shape("M8 0V-150H28L32 0Z", colours.shade, 0.16)}
  ${line("M-26-20H-6M4-20H26M-18-42H8M14-42H28M-26-64H-4M4-64H24M-16-86H12M-26-108H-8M2-108H24M-18-130H10", colours.shade, 1.6, 0.3)}${shape("M-9 0V-24a9 9 0 0118 0V0Z", colours.beam)}${shape("M-4-60v-14a4 4 0 018 0v14Z", colours.beam)}
  ${shape("M-31-150H31V-206H-31Z", colours.wall)}${shape("M8-150H31V-206H8Z", colours.shade, 0.13)}${shape("M-35-154H35V-148H-35ZM-35-210H35V-204H-35Z", colours.beam)}
  ${circle(0, -179, 21, colours.beam)}${circle(0, -179, 18, "#fff8e6")}${line("M0-194v3M0-167v3M-15-179h3M12-179h3", colours.beam, 1.8)}${line("M0-179L-9.7-176.4", colours.beam, 3)}${line("M0-179V-165", colours.beam, 2.2)}${circle(0, -179, 2, colours.beam)}
  ${shape("M-25-210H25V-234H-25Z", "#f7d9b4")}${line("M-25-210V-234M-8-210V-234M8-210V-234M25-210V-234", colours.beam, 3.4)}
  ${moving("sway", "0 -234 24 3.6", shape("M-7-217C-3-219-5-230 0-231C5-230 3-219 7-217Z", "#d99b36") + circle(0, -215, 2, "#a86f1f"))}
  ${shape("M-37-232C-20-240-12-262 0-290C12-262 20-240 37-232Z", colours.roof)}${shape("M0-290C12-262 20-240 37-232H12C10-250 6-270 0-290Z", colours.shade, 0.16)}${line("M0-288V-308", colours.beam, 2.2)}${moving("sway", "0 -300 14 4.4", shape("M0-306L20-301L0-296Z", "#d99b36"))}`);

/** A crossroads sign: two empty boards that point apart. */
const signpost = (x: number, y: number, scale: number): string => place(x, y, scale, `${shape("M-6 0L-4-150H5L7 0Z", "#4a2f3a")}${shape("M1 0V-150H5L7 0Z", "#2f1d2b", 0.5)}
  ${moving("sway", "0 -124 40 2.2", `${shape("M-4-140H78L98-124L78-108H-4Z", "#c98a56")}${shape("M-4-114H71L78-108H-4Z", "#8f5a3c", 0.6)}${line("M8-130H60M14-120H70", "#8f5a3c", 2, 0.55)}`)}
  ${moving("sway", "0 -84 40 2.8", `${shape("M4-100H-70L-90-84L-70-68H4Z", "#b57647")}${shape("M4-74H-63L-70-68H4Z", "#7c4a34", 0.6)}${line("M-8-90H-56M-14-80H-62", "#7c4a34", 2, 0.55)}`)}`);

/**
 * Wide landscapes for whole pages. They show the right end when there is little room, so what matters stands there.
 * Parts with the classes `scene-sun` and `scene-warmth` answer to the page (src/app/notebook.css).
 */
export const wideScenes: Readonly<Record<string, SceneDrawing>> = {
  "wide-home": { wind: 1, size: [1440, 820], draw: () => village(false) },
  "wide-home-phone": { wind: 1, size: [1440, 820], draw: () => village(true) },

  // Bulgarian language: children behind the school fly kites with the letters that are most often written wrong.
  "wide-language": { wind: 1.1, size: [1440, 430], draw: () => `${backdrop(1440, 430, "#7fb9d6", "#b9dcdc", "#fbe3bd")}
    ${circle(560, 96, 110, "#fff6dc", 0.2)}${circle(560, 96, 76, "#fff6dc", 0.3)}${circle(560, 96, 46, "#fff8e4")}
    ${cloud(120, 96, 1.1, "#ffffff", "#cfe3e6", 0.9, 1900)}${cloud(720, 64, 0.8, "#ffffff", "#cfe3e6", 0.85, 1900)}${cloud(1080, 176, 0.95, "#fffaf0", "#e4dcc8", 0.8, 1900)}
    ${shape("M0 236C140 190 240 226 360 196C480 168 560 222 690 206C830 188 900 156 1040 184C1160 208 1260 172 1440 190V430H0Z", "#8fb3b4")}${shape("M360 196C480 168 560 222 690 206C640 236 520 240 430 262C410 236 380 214 360 196ZM1040 184C1160 208 1260 172 1440 190V214C1300 206 1200 240 1100 232C1074 214 1060 198 1040 184Z", "#a9c7c1", 0.7)}
    ${shape("M0 282C200 226 380 292 600 262C840 230 1100 282 1440 226V430H0Z", "#6d9f86")}${line("M700 262C860 250 1000 270 1140 262M1180 254C1280 248 1360 238 1430 232", "#8ab79a", 3, 0.8)}
    ${repeat(24, (index) => pine(16 + index * 61 + ((index * 29) % 30), Math.round(274 - 14 * Math.sin(index / 2.6) - (index > 18 ? 18 : 0)), Number((0.24 + (index % 3) * 0.05).toFixed(2)), "#4d7f72", "#5f9382"))}
    ${shape("M0 330C240 270 480 330 760 300C1020 274 1240 320 1440 286V430H0Z", "#4f9467")}${shape("M640 312C860 284 1060 300 1240 306C1080 318 860 316 700 336Z", "#6aac74", 0.7)}
    ${poplar(772, 304, 0.95, "#2f6e56", "#458c68")}${poplar(806, 302, 1.15, "#2f6e56", "#458c68")}${school(838, 306, 0.86, dayHouse("#fff0d6", "#c2493f"))}${oak(1062, 306, 1.05, "#2f6e56", "#458c68")}
    ${revivalHouse(560, 312, 0.7, dayHouse("#fbdccb", "#a03744"), true)}${revivalHouse(650, 308, 0.62, dayHouse("#fff1dd", "#b2434a"))}${revivalHouse(1372, 296, 0.6, dayHouse("#f3d6b8", "#a03744"), true)}
    ${fence(12, 846, 318, 17, "#fff3dd", 14)}
    ${shape("M0 372C260 322 560 372 820 346C1080 322 1260 362 1440 334V430H0Z", "#2f7a5a")}${line("M1000 352C1020 336 990 326 960 312", "#e9d3a4", 6, 0.75)}
    ${kite("А", 1104, 356, 1176, 116, 0.92, ["#e4573d", "#f2a14e"], "#2b47b8")}${kite("Ъ", 1236, 352, 1330, 78, 1.12, ["#2b47b8", "#5f7ee0"], "#d2483f")}${kite("Я", 1010, 362, 1040, 74, 0.8, ["#8a3f7d", "#c878ae"], "#e8a13c")}
    ${birds("900 210 1440 60 0.8", "#4f6d7a", 3)}
    ${grass(130, 0, 1440, (x) => 366 - x / 65, "#4c9c6c", 17, 18)}` },

  // Mock exam: the square of a small town at half past eight in the morning, when the matura begins.
  "wide-exam": { wind: 0.9, size: [1440, 430], draw: () => `${backdrop(1440, 430, "#8fa9cf", "#d9b9c9", "#fbd0a4")}
    ${circle(980, 236, 150, "#fff1cf", 0.16)}${circle(980, 236, 104, "#fff1cf", 0.24)}${circle(980, 236, 62, "#fff4d8")}
    ${cloud(160, 92, 1.1, "#fbeef0", "#d9b3c4", 0.85, 1900)}${cloud(760, 78, 0.9, "#fbeef0", "#e0b4bf", 0.85, 1900)}${cloud(1240, 122, 0.8, "#fff0e4", "#eebfae", 0.8, 1900)}
    ${shape("M0 250C120 206 230 240 340 212C450 184 560 236 690 226C820 214 900 250 1040 236C1180 222 1290 190 1440 214V430H0Z", "#a98fb0")}${shape("M340 212C450 184 560 236 690 226C640 250 520 252 420 274C396 250 370 228 340 212ZM1040 236C1180 222 1290 190 1440 214V236C1310 224 1200 252 1100 262Z", "#c0a5bd", 0.65)}
    ${shape("M0 300C220 250 420 306 640 282C880 256 1140 302 1440 262V430H0Z", "#74849a")}
    ${repeat(23, (index) => pine(24 + index * 63 + ((index * 31) % 28), Math.round(292 - 12 * Math.sin(index / 2.8) - (index > 18 ? 14 : 0)), Number((0.24 + (index % 3) * 0.05).toFixed(2)), "#566a83", "#677c94"))}
    ${shape("M0 342C260 300 520 346 800 322C1060 300 1260 336 1440 314V430H0Z", "#43736f")}
    ${poplar(590, 330, 0.9, "#1f5350", "#33766c")}${revivalHouse(640, 332, 0.86, dayHouse("#fbdccb", "#a03744"), true)}${revivalHouse(752, 328, 0.98, dayHouse("#fff1dd", "#b2434a"))}${oak(872, 328, 1, "#1f5350", "#33766c")}
    ${revivalHouse(900, 326, 0.9, dayHouse("#f3d6b8", "#8f2f40"), true)}${poplar(1008, 326, 1.05, "#1f5350", "#33766c")}${revivalHouse(1238, 330, 1.02, dayHouse("#fbe6cf", "#a03744"), true)}${revivalHouse(1356, 326, 0.88, dayHouse("#fbdccb", "#8f2f40"))}${poplar(1212, 332, 0.8, "#1f5350", "#33766c")}
    ${shape("M0 366C300 330 600 366 900 344C1120 328 1280 350 1440 338V430H0Z", "#d9b99a")}${shape("M0 366C300 330 600 366 900 344C1120 328 1280 350 1440 338V350C1280 362 1120 342 900 358C600 380 300 346 0 382Z", "#ecd2b4", 0.8)}
    ${line("M980 372H1040M1070 384H1140M900 388H960M1180 370H1236M1262 392H1330M1010 404H1080M1150 410H1220M820 400H880M1350 372H1410", "#b8927a", 2.4, 0.5)}
    ${clockTower(1112, 352, 1.06, dayHouse("#fff1dd", "#9c3348"))}
    ${person(1016, 382, 0.74, "#2b47b8", "#f3c9a5", "#3c2526", shape("M9-44H17V-24H9Z", "#d2483f"))}${person(1044, 386, 0.74, "#b02e50", "#f3c9a5", "#6b3f2a", shape("M-17-44H-9V-24H-17Z", "#e8a13c"))}${person(1196, 378, 0.72, "#33766c", "#f3c9a5", "#2c1d1d", shape("M9-44H17V-24H9Z", "#2b47b8"))}
    ${birds("1150 96 1500 40 0.9", "#6b4a62", 4)}
    ${falling(9, "640 1460 180 400", 18, 1, () => shape("M-4 0C-3-4 3-4 4 0C2 3-2 3-4 0Z", "#fdeef0"))}` },

  // A page that is not there: a crossroads in the evening, where every path fades out.
  "wide-lost": { wind: 0.8, size: [1440, 430], draw: () => `${backdrop(1440, 430, "#2c3566", "#6f5b8f", "#e39a86")}
    ${repeat(34, (index) => circle((index * 211) % 1430, 14 + ((index * 67) % 150), 1 + (index % 3) * 0.5, "#fff3dc", 0.45 + (index % 4) * 0.12))}
    ${circle(1180, 96, 60, "#fff3dc", 0.12)}${circle(1180, 96, 34, "#fff3dc")}${circle(1170, 88, 6, "#e6d3bb", 0.7)}${circle(1190, 104, 4, "#e6d3bb", 0.7)}
    ${cloud(420, 110, 1, "#8a77a8", "#5f5488", 0.7, 1900)}${cloud(1000, 150, 0.8, "#a98bab", "#6f5b8f", 0.7, 1900)}
    ${shape("M0 262C160 214 300 250 440 226C610 196 720 250 880 234C1060 214 1230 250 1440 208V430H0Z", "#5a4d7d")}
    ${shape("M0 306C240 262 460 312 700 288C960 262 1200 308 1440 272V430H0Z", "#3f4370")}
    ${repeat(20, (index) => pine(30 + index * 73 + ((index * 37) % 30), Math.round(302 - 10 * Math.sin(index / 2.6)), Number((0.3 + (index % 3) * 0.08).toFixed(2)), "#2f3560", "#3d4675"))}
    ${shape("M0 346C300 306 620 352 900 326C1120 306 1290 338 1440 322V430H0Z", "#24495a")}
    ${shape("M930 430C960 396 1010 374 1070 360C1130 346 1180 340 1250 326L1262 331C1200 350 1150 362 1112 380C1082 394 1066 410 1058 430Z", "#c79a86", 0.85)}${shape("M1016 388C960 372 900 352 800 334L812 330C910 344 990 358 1070 372Z", "#c79a86", 0.7)}
    ${bareTree(740, 344, 1.3, "#1c2f45")}${oak(1352, 352, 1.2, "#16394a", "#1f4c5c")}${oak(610, 352, 0.8, "#16394a", "#1f4c5c")}
    ${signpost(1060, 368, 1.15)}
    ${line("M860 404q3-14 10-20M872 404q-1-12-6-22M1180 402q3-14 10-20M1192 402q-1-12-6-22M1290 396q3-14 10-20", "#3d7a78", 2.6)}
    ${falling(8, "640 1460 180 400", 16, 1, () => shape("M-5 0C-3-4 3-4 5 0C2 3-2 3-5 0Z", "#d9835f"))}` },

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
