"use client"

import { Loader2 } from "lucide-react"
import { Button, type ButtonProps } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface SubmitButtonProps extends ButtonProps {
  /** When true, shows a spinner and disables the button. */
  isPending?: boolean
  /** Label shown while pending — defaults to "Please wait…" */
  pendingLabel?: string
}

/**
 * Loading-aware submit button for use with server actions and useTransition.
 *
 * Usage:
 *   <SubmitButton isPending={isPending} className="w-full">
 *     Sign in
 *   </SubmitButton>
 */
export function SubmitButton({
  children,
  isPending = false,
  pendingLabel = "Please wait…",
  className,
  disabled,
  ...props
}: SubmitButtonProps) {
  return (
    <Button type="submit" disabled={isPending || disabled} className={cn(className)} {...props}>
      {isPending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
          <span>{pendingLabel}</span>
        </>
      ) : (
        children
      )}
    </Button>
  )
}
