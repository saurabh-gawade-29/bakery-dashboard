"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { MoreHorizontal, Send, CheckCircle, AlertCircle, Ban } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ConfirmDialog } from "@/components/shared/ConfirmDialog"
import {
  updateInvoiceStatusAction,
  voidInvoiceAction,
} from "@/features/invoices/actions/invoice.actions"
import type { InvoiceDetail } from "@/features/invoices/queries/invoice.queries"

interface InvoiceActionsProps {
  invoice: InvoiceDetail
  canUpdate: boolean
  canVoid: boolean
}

export function InvoiceActions({ invoice, canUpdate, canVoid }: InvoiceActionsProps) {
  const router = useRouter()
  const [isPending, setIsPending] = useState(false)
  const [voidOpen, setVoidOpen] = useState(false)

  const isVoid = invoice.status === "VOID"

  async function markAsIssued() {
    setIsPending(true)
    const result = await updateInvoiceStatusAction(invoice.id, { status: "ISSUED" })
    if (result.success) {
      toast.success("Invoice marked as issued")
      router.refresh()
    } else toast.error(result.error)
    setIsPending(false)
  }

  async function markAsOverdue() {
    setIsPending(true)
    const result = await updateInvoiceStatusAction(invoice.id, { status: "OVERDUE" })
    if (result.success) {
      toast.success("Invoice marked as overdue")
      router.refresh()
    } else toast.error(result.error)
    setIsPending(false)
  }

  async function markAsPaid() {
    setIsPending(true)
    const result = await updateInvoiceStatusAction(invoice.id, { status: "PAID" })
    if (result.success) {
      toast.success("Invoice marked as paid")
      router.refresh()
    } else toast.error(result.error)
    setIsPending(false)
  }

  async function handleVoid() {
    setIsPending(true)
    const result = await voidInvoiceAction(invoice.id)
    if (result.success) {
      toast.success("Invoice voided")
      router.refresh()
    } else toast.error(result.error)
    setIsPending(false)
    setVoidOpen(false)
  }

  if (isVoid) return null

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" disabled={isPending}>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          {canUpdate && invoice.status === "DRAFT" && (
            <DropdownMenuItem onClick={markAsIssued}>
              <Send className="mr-2 h-4 w-4" />
              Mark as issued
            </DropdownMenuItem>
          )}
          {canUpdate && invoice.status !== "PAID" && invoice.status !== "OVERDUE" && (
            <DropdownMenuItem onClick={markAsOverdue}>
              <AlertCircle className="mr-2 h-4 w-4" />
              Mark as overdue
            </DropdownMenuItem>
          )}
          {canUpdate && invoice.status !== "PAID" && (
            <DropdownMenuItem onClick={markAsPaid}>
              <CheckCircle className="mr-2 h-4 w-4" />
              Mark as paid
            </DropdownMenuItem>
          )}
          {canVoid && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={() => setVoidOpen(true)}
              >
                <Ban className="mr-2 h-4 w-4" />
                Void invoice
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        open={voidOpen}
        onOpenChange={(open) => {
          if (!open) setVoidOpen(false)
        }}
        title="Void this invoice?"
        description={`Invoice ${invoice.invoiceNumber} will be marked as void. This cannot be undone.`}
        confirmLabel="Void"
        onConfirm={handleVoid}
        isLoading={isPending}
        variant="destructive"
      />
    </>
  )
}
