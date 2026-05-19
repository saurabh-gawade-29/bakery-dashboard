"use client"

import { useTransition, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Eye, EyeOff, AlertCircle, CheckCircle2, ShieldCheck } from "lucide-react"
import Link from "next/link"

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { SubmitButton } from "@/components/forms/SubmitButton"
import { ResetPasswordSchema, type ResetPasswordInput } from "../schemas/auth.schema"
import { resetPasswordAction } from "../actions/auth.actions"

interface ResetPasswordFormProps {
  token: string
}

/**
 * Reads the token from props (passed by the page from searchParams).
 * The page validates the token exists before rendering this form.
 */
export function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  const [isPending, startTransition] = useTransition()
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [succeeded, setSucceeded] = useState(false)

  const form = useForm<ResetPasswordInput>({
    resolver: zodResolver(ResetPasswordSchema),
    defaultValues: { token, password: "", confirmPassword: "" },
  })

  function onSubmit(data: ResetPasswordInput) {
    startTransition(async () => {
      const result = await resetPasswordAction(data)
      if (result.success) {
        setSucceeded(true)
      } else {
        form.setError("root", { message: result.error })
        if (result.fieldErrors) {
          Object.entries(result.fieldErrors).forEach(([key, messages]) => {
            form.setError(key as keyof ResetPasswordInput, {
              message: messages[0],
            })
          })
        }
      }
    })
  }

  // ── Success ───────────────────────────────────────────────────
  if (succeeded) {
    return (
      <div className="space-y-4 text-center">
        <div className="flex justify-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
            <ShieldCheck className="h-6 w-6 text-green-600 dark:text-green-400" />
          </div>
        </div>
        <div className="space-y-1">
          <h3 className="font-semibold">Password updated</h3>
          <p className="text-sm text-muted-foreground">
            Your password has been changed successfully. You can now sign in with your new password.
          </p>
        </div>
        <Link
          href="/login"
          className="inline-flex w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90"
        >
          Sign in
        </Link>
      </div>
    )
  }

  const rootError = form.formState.errors.root?.message
  const newPassword = form.watch("password")

  // ── Password strength indicators ─────────────────────────────
  const checks = [
    { label: "At least 8 characters", pass: newPassword.length >= 8 },
    { label: "One uppercase letter", pass: /[A-Z]/.test(newPassword) },
    { label: "One lowercase letter", pass: /[a-z]/.test(newPassword) },
    { label: "One number", pass: /[0-9]/.test(newPassword) },
  ]

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-5">
        {rootError && (
          <Alert variant="destructive" role="alert">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{rootError}</AlertDescription>
          </Alert>
        )}

        {/* Hidden token field */}
        <input type="hidden" {...form.register("token")} />

        {/* New password */}
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>New password</FormLabel>
              <FormControl>
                <div className="relative">
                  <Input
                    type={showNew ? "text" : "password"}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    disabled={isPending}
                    className="pr-10"
                    {...field}
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label={showNew ? "Hide password" : "Show password"}
                    onClick={() => setShowNew((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showNew ? (
                      <EyeOff className="h-4 w-4" aria-hidden />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden />
                    )}
                  </button>
                </div>
              </FormControl>
              <FormMessage />

              {/* Strength checklist — visible once user starts typing */}
              {newPassword.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {checks.map((c) => (
                    <li
                      key={c.label}
                      className={`flex items-center gap-1.5 text-xs ${
                        c.pass ? "text-green-600 dark:text-green-400" : "text-muted-foreground"
                      }`}
                    >
                      <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden />
                      {c.label}
                    </li>
                  ))}
                </ul>
              )}
            </FormItem>
          )}
        />

        {/* Confirm password */}
        <FormField
          control={form.control}
          name="confirmPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Confirm new password</FormLabel>
              <FormControl>
                <div className="relative">
                  <Input
                    type={showConfirm ? "text" : "password"}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    disabled={isPending}
                    className="pr-10"
                    {...field}
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label={showConfirm ? "Hide" : "Show"}
                    onClick={() => setShowConfirm((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showConfirm ? (
                      <EyeOff className="h-4 w-4" aria-hidden />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden />
                    )}
                  </button>
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <SubmitButton isPending={isPending} pendingLabel="Updating…" className="w-full">
          Update password
        </SubmitButton>
      </form>
    </Form>
  )
}
