import Link from "next/link"
import { format, isToday, isTomorrow, formatDistanceToNow } from "date-fns"
import { ArrowRight, CalendarClock, MapPin, ShoppingBag, Truck } from "lucide-react"
import { DeliveryStatus } from "@prisma/client"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { UpcomingDeliveryRow } from "@/features/dashboard/queries/dashboard.queries"

// ── Helpers ───────────────────────────────────────────────────────

function formatScheduledAt(iso: string): string {
  const date = new Date(iso)
  if (isToday(date)) return `Today · ${format(date, "h:mm a")}`
  if (isTomorrow(date)) return `Tomorrow · ${format(date, "h:mm a")}`
  return format(date, "EEE d MMM · h:mm a")
}

function urgencyClass(iso: string): string {
  const date = new Date(iso)
  if (isToday(date)) return "text-amber-600 dark:text-amber-400"
  if (isTomorrow(date)) return "text-blue-600 dark:text-blue-400"
  return "text-muted-foreground"
}

const DELIVERY_STATUS_CONFIG: Record<DeliveryStatus, { label: string; className: string }> = {
  SCHEDULED: { label: "Scheduled", className: "bg-blue-500/10 text-blue-700 dark:text-blue-400" },
  PREPARING: {
    label: "Preparing",
    className: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  },
  DISPATCHED: {
    label: "Dispatched",
    className: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  },
  DELIVERED: {
    label: "Delivered",
    className: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  },
  FAILED: { label: "Failed", className: "bg-destructive/10 text-destructive" },
}

// ── Component ─────────────────────────────────────────────────────

interface UpcomingDeliveriesCardProps {
  deliveries: UpcomingDeliveryRow[]
}

export function UpcomingDeliveriesCard({ deliveries }: UpcomingDeliveriesCardProps) {
  const todayCount = deliveries.filter((d) => isToday(new Date(d.scheduledAt))).length

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-blue-500" />
            <div>
              <CardTitle className="text-base font-semibold">Upcoming Deliveries</CardTitle>
              <CardDescription>
                {deliveries.length === 0
                  ? "No deliveries scheduled"
                  : todayCount > 0
                    ? `${todayCount} today · ${deliveries.length} total this fortnight`
                    : `${deliveries.length} scheduled in the next 14 days`}
              </CardDescription>
            </div>
          </div>
          <Button variant="ghost" size="sm" asChild className="text-xs">
            <Link href="/deliveries">
              View all <ArrowRight className="ml-1 h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {deliveries.length === 0 ? (
          <div className="flex h-32 flex-col items-center justify-center gap-2 text-muted-foreground">
            <Truck className="h-8 w-8 opacity-40" />
            <p className="text-sm">No deliveries in the next 14 days</p>
          </div>
        ) : (
          <ul className="divide-y">
            {deliveries.map((delivery) => {
              const statusCfg = DELIVERY_STATUS_CONFIG[delivery.status]
              const isPickup = delivery.type === "PICKUP"

              return (
                <li key={delivery.id} className="flex items-start gap-3 px-6 py-3">
                  {/* Icon */}
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted">
                    {isPickup ? (
                      <ShoppingBag className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <Truck className="h-4 w-4 text-muted-foreground" />
                    )}
                  </div>

                  {/* Details */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/orders/${delivery.orderId}`}
                        className="truncate text-sm font-medium hover:underline"
                      >
                        {delivery.orderNumber}
                      </Link>
                      <Badge
                        variant="outline"
                        className={`shrink-0 text-xs ${statusCfg.className}`}
                      >
                        {statusCfg.label}
                      </Badge>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {delivery.customerName}
                    </p>
                    {delivery.addressLine && !isPickup && (
                      <p className="flex items-center gap-0.5 truncate text-xs text-muted-foreground">
                        <MapPin className="h-3 w-3 shrink-0" />
                        {delivery.addressLine}
                      </p>
                    )}
                  </div>

                  {/* Time */}
                  <div className="shrink-0 text-right">
                    <p className={`text-xs font-medium ${urgencyClass(delivery.scheduledAt)}`}>
                      {formatScheduledAt(delivery.scheduledAt)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {isPickup ? "Collection" : `₹${delivery.deliveryFee.toFixed(2)}`}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
