// Primary utility re-export — shadcn/ui components import cn from here
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

/**
 * Merge Tailwind CSS classes intelligently.
 * Resolves conflicts (e.g., "px-2 px-4" → "px-4") and conditionals.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}
