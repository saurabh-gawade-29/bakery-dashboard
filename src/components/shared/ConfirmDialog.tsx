"use client"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface ConfirmDialogBaseProps {
  title: string
  description: string
  confirmLabel?: string
  cancelLabel?: string
  variant?: "destructive" | "default"
  onConfirm: () => void | Promise<void>
  isLoading?: boolean
}

// Trigger-based (uncontrolled)
interface TriggerProps extends ConfirmDialogBaseProps {
  trigger: React.ReactNode
  open?: never
  onOpenChange?: never
}

// Controlled (open/onOpenChange)
interface ControlledProps extends ConfirmDialogBaseProps {
  trigger?: never
  open: boolean
  onOpenChange: (open: boolean) => void
}

type ConfirmDialogProps = TriggerProps | ControlledProps

/**
 * Reusable confirmation dialog for destructive actions.
 *
 * Supports two patterns:
 *
 * 1. Trigger-based (uncontrolled):
 *   <ConfirmDialog
 *     trigger={<Button variant="destructive">Delete</Button>}
 *     title="Delete?" description="…" onConfirm={handleDelete}
 *   />
 *
 * 2. Controlled (e.g. triggered from a DropdownMenu):
 *   <ConfirmDialog
 *     open={open} onOpenChange={setOpen}
 *     title="Archive?" description="…" onConfirm={handleArchive}
 *   />
 */
export function ConfirmDialog({
  trigger,
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "destructive",
  onConfirm,
  isLoading,
}: ConfirmDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      {trigger && <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>}
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isLoading}>{cancelLabel}</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={isLoading}
            className={cn(variant === "destructive" && buttonVariants({ variant: "destructive" }))}
          >
            {isLoading ? "Please wait…" : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
