import { Badge } from "@/components/ui/badge"
import type { OrderStatus } from "@prisma/client"
import { cn } from "@/lib/utils"

type StatusConfig = {
  label: string
  className: string
}

export const ORDER_STATUS_CONFIG: Record<OrderStatus, StatusConfig> = {
  INQUIRY: {
    label: "Inquiry",
    className: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300",
  },
  QUOTED: {
    label: "Quoted",
    className: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300",
  },
  CONFIRMED: {
    label: "Confirmed",
    className:
      "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300",
  },
  IN_PROGRESS: {
    label: "In Progress",
    className:
      "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300",
  },
  READY: {
    label: "Ready",
    className:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300",
  },
  OUT_FOR_DELIVERY: {
    label: "Out for Delivery",
    className: "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/40 dark:text-teal-300",
  },
  DELIVERED: {
    label: "Delivered",
    className:
      "bg-green-50 text-green-700 border-green-200 dark:bg-green-950/40 dark:text-green-300",
  },
  COMPLETED: {
    label: "Completed",
    className:
      "bg-green-100 text-green-800 border-green-300 dark:bg-green-950/60 dark:text-green-200",
  },
  CANCELLED: {
    label: "Cancelled",
    className: "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300",
  },
}

interface OrderStatusBadgeProps {
  status: OrderStatus
  className?: string
}

export function OrderStatusBadge({ status, className }: OrderStatusBadgeProps) {
  const config = ORDER_STATUS_CONFIG[status]
  return (
    <Badge variant="outline" className={cn(config.className, className)}>
      {config.label}
    </Badge>
  )
}
