import { Badge } from "@/components/ui/badge"
import type { DeliveryStatus } from "@prisma/client"
import { cn } from "@/lib/utils"

type StatusConfig = {
  label: string
  className: string
}

export const DELIVERY_STATUS_CONFIG: Record<DeliveryStatus, StatusConfig> = {
  SCHEDULED: {
    label: "Scheduled",
    className: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300",
  },
  PREPARING: {
    label: "Preparing",
    className:
      "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300",
  },
  DISPATCHED: {
    label: "Dispatched",
    className:
      "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300",
  },
  DELIVERED: {
    label: "Delivered",
    className:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300",
  },
  FAILED: {
    label: "Failed",
    className: "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300",
  },
}

interface DeliveryStatusBadgeProps {
  status: DeliveryStatus
  className?: string
}

export function DeliveryStatusBadge({ status, className }: DeliveryStatusBadgeProps) {
  const config = DELIVERY_STATUS_CONFIG[status]
  return (
    <Badge variant="outline" className={cn(config.className, className)}>
      {config.label}
    </Badge>
  )
}
