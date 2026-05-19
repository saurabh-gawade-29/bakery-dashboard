import { formatDate, formatDateTime } from "@/lib/utils/dates"
import { ORDER_STATUS_CONFIG } from "@/features/orders/components/OrderStatusBadge"
import type { OrderStatusHistoryRow } from "@/server/repositories/order.repository"
import { CheckCircle2, Circle } from "lucide-react"

interface OrderStatusTimelineProps {
  history: OrderStatusHistoryRow[]
}

export function OrderStatusTimeline({ history }: OrderStatusTimelineProps) {
  if (history.length === 0) {
    return <p className="text-sm text-muted-foreground">No status history.</p>
  }

  return (
    <ol className="relative space-y-0">
      {history.map((entry, index) => {
        const config = ORDER_STATUS_CONFIG[entry.toStatus]
        const isFirst = index === 0
        const isLast = index === history.length - 1

        return (
          <li key={entry.id} className="flex gap-3">
            {/* Timeline spine */}
            <div className="flex flex-col items-center">
              <div className={isFirst ? "text-primary" : "text-muted-foreground/50"}>
                {isFirst ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                ) : (
                  <Circle className="mt-0.5 h-4 w-4 shrink-0" />
                )}
              </div>
              {!isLast && <div className="mb-1 mt-1 w-px flex-1 bg-border" />}
            </div>

            {/* Content */}
            <div className={isLast ? "pb-0" : "pb-4"}>
              <p className="text-sm font-medium leading-none">{config.label}</p>
              {entry.note && <p className="mt-0.5 text-xs text-muted-foreground">{entry.note}</p>}
              <p className="mt-1 text-xs text-muted-foreground">
                {entry.changedByName && (
                  <span className="font-medium">{entry.changedByName} · </span>
                )}
                {formatDateTime(new Date(entry.createdAt))}
              </p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
