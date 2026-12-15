import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Decorative line art for page heroes: one subject drawn in `ink` over a pale coral disc, with a
 * dashed ring and a few coral marks, as DESIGN.md section 6 describes. It carries no meaning and no
 * text, and is hidden from assistive technology. Every stroke uses pathLength="1" so the shared
 * `.stroke-draw` class can draw it once when the page opens (public-surfaces.css).
 */
export type HeroIllustrationKind = "pages" | "book" | "quill" | "pencil" | "checklist" | "clock" | "letter" | "search";

/** The subject of each drawing, inside a 200×200 box centred on (100, 100). */
const subjects: Record<HeroIllustrationKind, ReactNode> = {
  // Three stacked pages: the learning hub.
  pages: <>
    <path pathLength={1} d="M70 56h52l16 16v76H70Z" />
    <path pathLength={1} d="M58 68v92h68" />
    <path pathLength={1} d="M122 56v16h16M84 92h40M84 108h40M84 124h26" />
  </>,
  // An open book: literature.
  book: <>
    <path pathLength={1} d="M100 74c-14-10-34-12-52-10v70c18-2 38 0 52 10 14-10 34-12 52-10V64c-18-2-38 0-52 10Z" />
    <path pathLength={1} d="M100 74v70" />
    <path pathLength={1} d="M60 84c10-1 21 0 30 3M60 100c10-1 21 0 30 3M60 116c10-1 21 0 30 3M110 87c9-3 20-4 30-3M110 103c9-3 20-4 30-3" />
  </>,
  // A quill over a line: authors.
  quill: <>
    <path pathLength={1} d="M146 48C108 54 80 82 66 144" />
    <path pathLength={1} d="M146 48c-6 32-28 58-62 70" />
    <path pathLength={1} d="M84 118c12-20 30-38 50-50" />
    <path pathLength={1} d="M56 152h56" />
  </>,
  // A pencil over ruled lines: language lessons.
  pencil: <>
    <path pathLength={1} d="M50 148h100M50 124h44M50 100h30" />
    <path pathLength={1} d="m98 128 46-46 14 14-46 46-20 6Z" />
    <path pathLength={1} d="m134 92 14 14" />
  </>,
  // A sheet with ticked boxes: practice.
  checklist: <>
    <path pathLength={1} d="M62 50h76v100H62Z" />
    <path pathLength={1} d="M76 74h12v12H76ZM76 104h12v12H76ZM76 134h12" />
    <path pathLength={1} d="M98 80h28M98 110h28M98 138h18" />
    <path pathLength={1} d="m72 76 6 6 12-14M72 106l6 6 12-14" />
  </>,
  // A stopwatch: the mock exam.
  clock: <>
    <circle pathLength={1} cx="100" cy="108" r="44" />
    <path pathLength={1} d="M100 108V82M100 108l18 12" />
    <path pathLength={1} d="M90 56h20M100 56v8M138 70l8-8" />
  </>,
  // A magnifying glass over lines of text: search.
  search: <>
    <path pathLength={1} d="M52 64h56M52 84h40M52 104h30M52 124h44" />
    <circle pathLength={1} cx="116" cy="104" r="28" />
    <path pathLength={1} d="m136 124 22 22" />
  </>,
  // A large serif letter on a page: the project.
  letter: <>
    <path pathLength={1} d="M64 52h72v96H64Z" />
    <path pathLength={1} d="M84 128V76h34M84 100h24c10 0 16 6 16 14s-6 14-16 14H84" />
  </>,
};

export function HeroIllustration({ kind, className, quick = false }: {
  kind: HeroIllustrationKind;
  className?: string;
  /** Content-tier pages draw within `moderate`; showcase pages may take `deliberate`. */
  quick?: boolean;
}) {
  return <svg aria-hidden="true" focusable="false" viewBox="0 0 200 200" fill="none"
    className={cn("hero-illustration stroke-draw", quick && "stroke-draw-quick", className)}>
    <circle cx="100" cy="100" r="78" className="hero-illustration-disc" />
    <circle pathLength={1} cx="100" cy="100" r="92" className="hero-illustration-ring" />
    <g stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="text-ink">{subjects[kind]}</g>
    <g className="hero-illustration-marks">
      <circle cx="168" cy="44" r="5" />
      <circle cx="30" cy="140" r="3.5" />
      <path pathLength={1} d="M160 160l8 8M168 160l-8 8" />
    </g>
  </svg>;
}
