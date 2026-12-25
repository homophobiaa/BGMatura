/**
 * Decorative line drawing for the header of a lesson: a pencil over ruled lines, in `rose-decorative`. Works and
 * authors have scenes instead (src/features/scenes). Hidden from assistive technology.
 */
export function LessonLineArt({ className = "" }: { className?: string }) {
  return <svg aria-hidden="true" focusable="false" viewBox="0 0 120 120" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`text-rose-decorative ${className}`}>
    <path d="M16 96h88M16 76h40M16 56h28" />
    <path d="m58 82 36-36 10 10-36 36-14 4Z" />
    <path d="m88 52 10 10" />
  </svg>;
}
