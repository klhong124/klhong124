import { ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";
import { fontSize } from "@/lib/tokens";

/**
 * tailwind-merge only knows Tailwind's own font sizes and takes any other
 * `text-*` class for a colour. Without the site's sizes here, `text-fg` would
 * remove `text-fluid-sm`.
 */
const twMerge = extendTailwindMerge({
  extend: { classGroups: { "font-size": [{ text: Object.keys(fontSize) }] } },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
