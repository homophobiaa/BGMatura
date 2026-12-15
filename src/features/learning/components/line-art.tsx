import type { LearningRecordKind } from "./transition-names";

/**
 * Decorative line art for learning headers: simple strokes in `coral-decorative` on cream,
 * as DESIGN.md section 6 describes. It carries no meaning and is hidden from assistive technology.
 */
const drawings: Record<LearningRecordKind | "catalog", React.ReactNode> = {
  // An open book.
  work: <>
    <path d="M60 34c-12-8-28-10-44-8v60c16-2 32 0 44 8 12-8 28-10 44-8V26c-16-2-32 0-44 8Z" />
    <path d="M60 34v60" />
    <path d="M26 42c9-1 18 0 25 3M26 54c9-1 18 0 25 3M69 45c7-3 16-4 25-3M69 57c7-3 16-4 25-3" />
  </>,
  // A quill.
  author: <>
    <path d="M96 18C64 22 40 46 30 92" />
    <path d="M96 18c-4 26-22 48-50 58" />
    <path d="M46 76c10-16 24-30 40-40" />
    <path d="M24 100h36" />
  </>,
  // A pencil over ruled lines.
  lesson: <>
    <path d="M16 96h88M16 76h40M16 56h28" />
    <path d="m58 82 36-36 10 10-36 36-14 4Z" />
    <path d="m88 52 10 10" />
  </>,
  // Three stacked pages.
  catalog: <>
    <path d="M30 28h52l12 12v58H30Z" />
    <path d="M22 36v66h56" />
    <path d="M82 28v12h12M42 54h36M42 66h36M42 78h24" />
  </>,
};

export function LearningLineArt({ kind, className = "" }: { kind: LearningRecordKind | "catalog"; className?: string }) {
  return <svg aria-hidden="true" focusable="false" viewBox="0 0 120 120" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`text-coral-decorative ${className}`}>
    {drawings[kind]}
  </svg>;
}
