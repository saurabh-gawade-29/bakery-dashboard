import type { Metadata } from "next"
import Link from "next/link"
import { ChevronLeft } from "lucide-react"
import { ForgotPasswordForm } from "@/features/auth/components/ForgotPasswordForm"

export const metadata: Metadata = { title: "Forgot Password" }

export default function ForgotPasswordPage() {
  return (
    <div className="rounded-xl border bg-card shadow-sm">
      <div className="p-8">
        {/* Back link */}
        <Link
          href="/login"
          className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          Back to sign in
        </Link>

        {/* Header */}
        <div className="mb-6 space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Forgot your password?</h1>
          <p className="text-sm text-muted-foreground">
            Enter your email address and we&apos;ll send you a reset link if an account exists.
          </p>
        </div>

        <ForgotPasswordForm />
      </div>
    </div>
  )
}
