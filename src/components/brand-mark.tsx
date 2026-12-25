import { cn } from "@/lib/utils";

/**
 * The logo mark (#293): a sun rising over an open book, seen through the arched window that also frames the
 * scenes of the works. The same drawing is the favicon (src/app/icon.svg); a unit test keeps them identical.
 * Decorative: the name beside it, or the link around it, carries the meaning. Inside an element with the
 * class `brand-link` the sun rises a little on hover and focus (src/app/site-motion.css).
 */
export function BrandMark({ className }: { className?: string }) {
  return <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false" className={cn("size-9 shrink-0", className)}>
    <path d="M5 32a27 27 0 0 1 54 0v21a6 6 0 0 1-6 6H11a6 6 0 0 1-6-6Z" fill="#f7b59b" />
    <circle className="brand-sun" cx="32" cy="32" r="12.500" fill="#fff4d8" />
    <path d="M5 42c10-6 21-3 27 4 6-7 17-10 27-4v11a6 6 0 0 1-6 6H11a6 6 0 0 1-6-6Z" fill="#123b3b" />
    <path d="M5 50c10-6 21-3 27 4 6-7 17-10 27-4v3a6 6 0 0 1-6 6H11a6 6 0 0 1-6-6Z" fill="#b3304c" />
  </svg>;
}
