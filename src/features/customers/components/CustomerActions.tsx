"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { UserX, UserCheck } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/shared/ConfirmDialog"
import {
  deactivateCustomerAction,
  reactivateCustomerAction,
} from "@/features/customers/actions/customer.actions"

interface CustomerActionsProps {
  customerId: string
  isActive: boolean
  customerName: string
  isAdmin: boolean
}

export function CustomerActions({
  customerId,
  isActive,
  customerName,
  isAdmin,
}: CustomerActionsProps) {
  const router = useRouter()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [isPending, setIsPending] = useState(false)

  if (!isAdmin) return null

  async function handleDeactivate() {
    setIsPending(true)
    try {
      const result = await deactivateCustomerAction(customerId)
      if (result.success) {
        toast.success("Customer deactivated")
        router.refresh()
      } else {
        toast.error(result.error)
      }
    } finally {
      setIsPending(false)
      setConfirmOpen(false)
    }
  }

  async function handleReactivate() {
    setIsPending(true)
    try {
      const result = await reactivateCustomerAction(customerId)
      if (result.success) {
        toast.success("Customer reactivated")
        router.refresh()
      } else {
        toast.error(result.error)
      }
    } finally {
      setIsPending(false)
    }
  }

  if (isActive) {
    return (
      <>
        <Button
          variant="ghost"
          size="sm"
          className="text-muted-foreground"
          onClick={() => setConfirmOpen(true)}
        >
          <UserX className="mr-2 h-4 w-4" />
          Deactivate
        </Button>
        <ConfirmDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          title="Deactivate customer?"
          description={`"${customerName}" will be hidden from order creation. Their data and order history are preserved.`}
          confirmLabel="Deactivate"
          onConfirm={handleDeactivate}
          isLoading={isPending}
        />
      </>
    )
  }

  return (
    <Button variant="ghost" size="sm" disabled={isPending} onClick={handleReactivate}>
      <UserCheck className="mr-2 h-4 w-4" />
      Reactivate
    </Button>
  )
}
