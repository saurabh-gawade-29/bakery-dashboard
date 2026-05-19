"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"
import { PlusCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  RecordPaymentSchema,
  type RecordPaymentValues,
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS,
} from "@/features/invoices/schemas/invoice.schema"
import { recordPaymentAction } from "@/features/invoices/actions/invoice.actions"
import { formatCurrency } from "@/lib/utils/currency"

interface RecordPaymentDialogProps {
  invoiceId: string
  balanceDue: number
}

export function RecordPaymentDialog({ invoiceId, balanceDue }: RecordPaymentDialogProps) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [isPending, setIsPending] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<RecordPaymentValues>({
    resolver: zodResolver(RecordPaymentSchema),
    defaultValues: {
      invoiceId,
      amount: balanceDue > 0 ? balanceDue : undefined,
      method: "BANK_TRANSFER",
    },
  })

  async function onSubmit(data: RecordPaymentValues) {
    setIsPending(true)
    try {
      const result = await recordPaymentAction(data)
      if (result.success) {
        toast.success("Payment recorded")
        reset()
        setOpen(false)
        router.refresh()
      } else {
        toast.error(result.error)
      }
    } finally {
      setIsPending(false)
    }
  }

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)} disabled={balanceDue <= 0}>
        <PlusCircle className="mr-2 h-4 w-4" />
        Record payment
      </Button>

      <Dialog
        open={open}
        onOpenChange={(v) => {
          if (!v) setOpen(false)
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Record payment</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <input type="hidden" {...register("invoiceId")} />

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="pay-amount">Amount (₹)</Label>
                <Input
                  id="pay-amount"
                  type="number"
                  min={0.01}
                  step={0.01}
                  placeholder={balanceDue.toFixed(2)}
                  {...register("amount", { valueAsNumber: true })}
                  className="mt-1"
                  autoFocus
                />
                {errors.amount && (
                  <p className="mt-1 text-xs text-destructive">{errors.amount.message}</p>
                )}
                {balanceDue > 0 && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Balance due: {formatCurrency(balanceDue)}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="pay-method">Method</Label>
                <select
                  id="pay-method"
                  {...register("method")}
                  className="mt-1 flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {PAYMENT_METHOD_LABELS[m]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label htmlFor="pay-date">Date</Label>
                <Input id="pay-date" type="date" {...register("paidAt")} className="mt-1" />
              </div>

              <div className="sm:col-span-2">
                <Label htmlFor="pay-reference">Reference (optional)</Label>
                <Input
                  id="pay-reference"
                  placeholder="e.g. transaction ID"
                  {...register("reference")}
                  className="mt-1"
                />
              </div>

              <div className="sm:col-span-2">
                <Label htmlFor="pay-notes">Notes (optional)</Label>
                <Input
                  id="pay-notes"
                  placeholder="Any additional notes"
                  {...register("notes")}
                  className="mt-1"
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Saving…" : "Record payment"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
