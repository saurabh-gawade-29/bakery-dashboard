"use client"

import { ThemeProvider as NextThemesProvider } from "next-themes"
import type { ThemeProviderProps } from "next-themes"

/**
 * Thin wrapper around next-themes ThemeProvider.
 * Exists so the root layout (a Server Component) can import this
 * without pulling "use client" into the layout itself.
 */
export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  return <NextThemesProvider {...props}>{children}</NextThemesProvider>
}
