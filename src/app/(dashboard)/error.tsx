"use client"

import { useEffect } from "react"
import { AlertTriangle, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"

interface ErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

/**
 * Dashboard-level error boundary.
 * Catches errors from any page inside the (dashboard) route group
 * and renders them inside the existing sidebar/header shell.
 */
export default function DashboardError({ error, reset }: ErrorProps) {
  useEffect(() => {
    // TODO: replace with Sentry.captureException(error) or equivalent
    console.error("[Dashboard Error]", error)
  }, [error])

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-20 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10">
        <AlertTriangle className="h-7 w-7 text-destructive" />
      </div>

      <div className="max-w-md space-y-2">
        <h2 className="text-xl font-semibold">Something went wrong</h2>
        <p className="text-sm text-muted-foreground">
          This page encountered an error. You can try again or navigate to another section of the
          dashboard.
        </p>
        {process.env.NODE_ENV === "development" && error.message && (
          <pre className="mt-3 overflow-x-auto rounded-md bg-muted px-4 py-3 text-left text-xs text-destructive">
            {error.message}
            {error.digest && `\nDigest: ${error.digest}`}
          </pre>
        )}
      </div>

      <Button onClick={reset} variant="outline" className="gap-2">
        <RefreshCw className="h-4 w-4" />
        Try again
      </Button>
    </div>
  )
}
