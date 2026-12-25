import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * tailwind-merge only knows Tailwind's default font sizes. Without this list it reads our type scale
 * (`text-display-md`, `text-caption`, …, DESIGN.md section 4) as text colours and drops it whenever a
 * colour such as `text-ink` follows in the same `cn()` call.
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: ["display-hero", "display-xl", "display-lg", "display-md", "title", "body-lg", "body", "label", "caption", "note"] }],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
