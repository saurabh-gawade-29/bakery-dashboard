import type { Metadata } from "next"
import { CakeSlice } from "lucide-react"

export const metadata: Metadata = {
  title: {
    default: "Sign In",
    template: "%s | Bakery Dashboard",
  },
}

/**
 * Centered card layout for all auth pages (login, forgot-password, reset-password).
 * Deliberately minimal — no sidebar, no nav.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-muted/30 px-4">
      {/* Brand mark */}
      <div className="mb-8 flex flex-col items-center gap-2 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary shadow-sm">
          <CakeSlice className="h-6 w-6 text-primary-foreground" />
        </div>
        <p className="text-sm text-muted-foreground">Bakery Dashboard</p>
      </div>

      {/* Page content (form card) */}
      <div className="w-full max-w-sm">{children}</div>

      {/* Footer */}
      <p className="mt-8 text-center text-xs text-muted-foreground">
        &copy; {new Date().getFullYear()} Sweet Layers Bakery. All rights reserved.
      </p>
    </div>
  )
}
