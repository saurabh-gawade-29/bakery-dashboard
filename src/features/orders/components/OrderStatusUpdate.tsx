"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ChevronDown } from "lucide-react"
import { ORDER_STATUS_CONFIG } from "@/features/orders/components/OrderStatusBadge"
import { updateOrderStatusAction, cancelOrderAction } from "@/features/orders/actions/order.actions"
import type { OrderStatus } from "@prisma/client"
import { ORDER_STATUSES } from "@/features/orders/schemas/order.schema"

// Progression flow — statuses available for manual advancement
const PROGRESSION_MAP: Record<OrderStatus, OrderStatus[]> = {
  INQUIRY: ["QUOTED", "CONFIRMED", "CANCELLED"],
  QUOTED: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["IN_PROGRESS", "CANCELLED"],
  IN_PROGRESS: ["READY", "CANCELLED"],
  READY: ["OUT_FOR_DELIVERY", "DELIVERED", "COMPLETED"],
  OUT_FOR_DELIVERY: ["DELIVERED"],
  DELIVERED: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: ["INQUIRY"],
}

interface OrderStatusUpdateProps {
  orderId: string
  currentStatus: OrderStatus
  isAdmin: boolean
}

export function OrderStatusUpdate({ orderId, currentStatus, isAdmin }: OrderStatusUpdateProps) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [targetStatus, setTarget] = useState<OrderStatus | null>(null)
  const [note, setNote] = useState("")

  const available = isAdmin
    ? (ORDER_STATUSES as unknown as OrderStatus[]).filter((s) => s !== currentStatus)
    : PROGRESSION_MAP[currentStatus]

  if (available.length === 0) return null

  function openDialog(status: OrderStatus) {
    setTarget(status)
    setNote("")
    setDialogOpen(true)
  }

  async function handleConfirm() {
    if (!targetStatus) return
    setPending(true)
    try {
      const action =
        targetStatus === "CANCELLED"
          ? cancelOrderAction(orderId, note || undefined)
          : updateOrderStatusAction(orderId, { status: targetStatus, note: note || null })

      const result = await action
      if (result.success) {
        toast.success(`Order marked as ${ORDER_STATUS_CONFIG[targetStatus].label}`)
        setDialogOpen(false)
        router.refresh()
      } else {
        toast.error(result.error)
      }
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm">
            Update Status
            <ChevronDown className="ml-2 h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {available.map((status, idx) => {
            const isCancel = status === "CANCELLED"
            const prev = available[idx - 1]
            const showSep = isCancel && prev && prev !== "CANCELLED"
            return (
              <span key={status}>
                {showSep && <DropdownMenuSeparator />}
                <DropdownMenuItem
                  onClick={() => openDialog(status)}
                  className={isCancel ? "text-destructive focus:text-destructive" : ""}
                >
                  {ORDER_STATUS_CONFIG[status].label}
                </DropdownMenuItem>
              </span>
            )
          })}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {targetStatus
                ? `Mark as ${ORDER_STATUS_CONFIG[targetStatus].label}`
                : "Update Status"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label htmlFor="status-note" className="text-sm">
                Note <span className="text-muted-foreground">(optional)</span>
              </Label>
              <Textarea
                id="status-note"
                placeholder="Add a note about this status change…"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                className="mt-1.5"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleConfirm}
              disabled={pending}
              variant={targetStatus === "CANCELLED" ? "destructive" : "default"}
            >
              {pending ? "Saving…" : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
