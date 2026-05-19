import type { Metadata } from "next"
import { Suspense } from "react"
import { LoginForm } from "@/features/auth/components/LoginForm"
import { Skeleton } from "@/components/ui/skeleton"

export const metadata: Metadata = { title: "Sign In" }

/**
 * LoginForm uses useSearchParams() which requires a Suspense boundary.
 * The skeleton prevents the whole page from being server-rendered as a fallback.
 */
function LoginFormSkeleton() {
  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-9 w-full" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-9 w-full" />
      </div>
      <Skeleton className="h-9 w-full" />
    </div>
  )
}

export default function LoginPage() {
  return (
    <div className="rounded-xl border bg-card shadow-sm">
      <div className="p-8">
        {/* Header */}
        <div className="mb-6 space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
          <p className="text-sm text-muted-foreground">Sign in to manage your bakery</p>
        </div>

        {/* Form */}
        <Suspense fallback={<LoginFormSkeleton />}>
          <LoginForm />
        </Suspense>
      </div>

      {/* Footer hint */}
      <div className="rounded-b-xl border-t bg-muted/40 px-8 py-4">
        <p className="text-xs text-muted-foreground">
          Having trouble signing in? Contact your administrator.
        </p>
      </div>
    </div>
  )
}
