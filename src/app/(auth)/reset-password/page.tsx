import type { Metadata } from "next"
import Link from "next/link"
import { AlertTriangle } from "lucide-react"
import { ResetPasswordForm } from "@/features/auth/components/ResetPasswordForm"

export const metadata: Metadata = { title: "Reset Password" }

interface ResetPasswordPageProps {
  searchParams: Promise<{ token?: string }>
}

/**
 * The token comes from the reset email link:
 *   /reset-password?token=<uuid>
 *
 * We intentionally do NOT validate the token on the server here — that
 * happens inside the resetPasswordAction. This avoids leaking whether a
 * token is valid before the user submits.
 *
 * We DO check that a token query param is present to show a helpful error
 * rather than a broken form.
 */
export default async function ResetPasswordPage({ searchParams }: ResetPasswordPageProps) {
  const { token } = await searchParams

  // No token in URL — likely direct navigation or expired link
  if (!token) {
    return (
      <div className="rounded-xl border bg-card shadow-sm">
        <div className="p-8 text-center">
          <div className="mb-4 flex justify-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
              <AlertTriangle className="h-6 w-6 text-destructive" />
            </div>
          </div>
          <h1 className="text-xl font-semibold">Invalid reset link</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            This password reset link is missing or invalid. Please request a new one.
          </p>
          <Link
            href="/forgot-password"
            className="mt-6 inline-flex w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90"
          >
            Request new link
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-xl border bg-card shadow-sm">
      <div className="p-8">
        <div className="mb-6 space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Set new password</h1>
          <p className="text-sm text-muted-foreground">
            Your new password must be at least 8 characters and include uppercase, lowercase, and a
            number.
          </p>
        </div>

        <ResetPasswordForm token={token} />
      </div>
    </div>
  )
}
