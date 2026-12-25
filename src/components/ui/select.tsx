import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

import { inputClassName } from "./input";

/**
 * A drop-down in the site's own style. It stays the browser's own `<select>`, so the keyboard, screen
 * readers, forms without JavaScript and the phone's own list keep working; where the browser lets a page
 * style the open list too, that follows the site as well. Styles: `.select-control` in src/app/controls.css.
 */
export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select data-slot="select" className={cn(inputClassName, "select-control", className)} {...props} />;
}
