"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ChevronDown } from "lucide-react"
import { DELIVERY_STATUS_CONFIG } from "@/features/deliveries/components/DeliveryStatusBadge"
import { updateDeliveryStatusAction } from "@/features/deliveries/actions/delivery.actions"
import type { DeliveryStatus } from "@prisma/client"
import { DELIVERY_STATUSES } from "@/features/deliveries/schemas/delivery.schema"

// What transitions are allowed from each status
const NEXT_STATUSES: Record<DeliveryStatus, DeliveryStatus[]> = {
  SCHEDULED: ["PREPARING", "DISPATCHED", "FAILED"],
  PREPARING: ["DISPATCHED", "FAILED"],
  DISPATCHED: ["DELIVERED", "FAILED"],
  DELIVERED: [],
  FAILED: ["SCHEDULED"],
}

interface DeliveryStatusUpdateProps {
  deliveryId: string
  currentStatus: DeliveryStatus
  isAdmin: boolean
}

export function DeliveryStatusUpdate({
  deliveryId,
  currentStatus,
  isAdmin,
}: DeliveryStatusUpdateProps) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [target, setTarget] = useState<DeliveryStatus | null>(null)
  const [deliveredAt, setDeliveredAt] = useState("")
  const [failureReason, setReason] = useState("")

  const available: DeliveryStatus[] = isAdmin
    ? (DELIVERY_STATUSES as unknown as DeliveryStatus[]).filter((s) => s !== currentStatus)
    : NEXT_STATUSES[currentStatus]

  if (available.length === 0) return null

  function open(status: DeliveryStatus) {
    setTarget(status)
    setDeliveredAt("")
    setReason("")
    setDialogOpen(true)
  }

  async function handleConfirm() {
    if (!target) return
    setPending(true)
    try {
      const result = await updateDeliveryStatusAction(deliveryId, {
        status: target,
        deliveredAt: target === "DELIVERED" && deliveredAt ? deliveredAt : null,
        failureReason: target === "FAILED" && failureReason ? failureReason : null,
      })
      if (result.success) {
        toast.success(`Delivery marked as ${DELIVERY_STATUS_CONFIG[target].label}`)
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
            const isFail = status === "FAILED"
            const prev = available[idx - 1]
            const showSep = isFail && prev && prev !== "FAILED"
            return (
              <span key={status}>
                {showSep && <DropdownMenuSeparator />}
                <DropdownMenuItem
                  onClick={() => open(status)}
                  className={isFail ? "text-destructive focus:text-destructive" : ""}
                >
                  {DELIVERY_STATUS_CONFIG[status].label}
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
              {target
                ? `Mark as ${DELIVERY_STATUS_CONFIG[target].label}`
                : "Update Delivery Status"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3 py-2">
            {target === "DELIVERED" && (
              <div>
                <Label htmlFor="delivered-at">
                  Delivered at <span className="text-muted-foreground">(optional)</span>
                </Label>
                <Input
                  id="delivered-at"
                  type="datetime-local"
                  value={deliveredAt}
                  onChange={(e) => setDeliveredAt(e.target.value)}
                  className="mt-1.5"
                />
              </div>
            )}
            {target === "FAILED" && (
              <div>
                <Label htmlFor="failure-reason">
                  Failure reason <span className="text-muted-foreground">(optional)</span>
                </Label>
                <Input
                  id="failure-reason"
                  value={failureReason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. No one home, wrong address…"
                  className="mt-1.5"
                />
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleConfirm}
              disabled={pending}
              variant={target === "FAILED" ? "destructive" : "default"}
            >
              {pending ? "Saving…" : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
