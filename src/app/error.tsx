"use client"

import { useEffect } from "react"
import { AlertTriangle } from "lucide-react"
import { Button } from "@/components/ui/button"

interface ErrorPageProps {
  error: Error & { digest?: string }
  reset: () => void
}

/**
 * Global error boundary — caught by Next.js when an unhandled error
 * propagates from a Server Component or page.
 */
export default function GlobalError({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    // Log to an error reporting service (e.g., Sentry) in production
    console.error(error)
  }, [error])

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
        <AlertTriangle className="h-6 w-6 text-destructive" />
      </div>
      <div className="space-y-1">
        <h1 className="text-xl font-semibold">Something went wrong</h1>
        <p className="max-w-md text-sm text-muted-foreground">
          An unexpected error occurred. Please try again. If the problem persists, contact your
          system administrator.
        </p>
        {process.env.NODE_ENV === "development" && (
          <p className="mt-2 max-w-lg rounded bg-muted px-3 py-2 text-left font-mono text-xs text-destructive">
            {error.message}
          </p>
        )}
      </div>
      <Button onClick={reset}>Try again</Button>
    </div>
  )
}
