import Link from "next/link"
import { format } from "date-fns"
import { ArrowRight } from "lucide-react"
import { OrderStatus } from "@prisma/client"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatCurrency } from "@/lib/utils/currency"
import type { RecentOrderRow } from "@/features/dashboard/queries/dashboard.queries"

// ── Status config ─────────────────────────────────────────────────

const STATUS_CONFIG: Record<
  OrderStatus,
  { label: string; variant: "default" | "secondary" | "outline" | "destructive" }
> = {
  INQUIRY: { label: "Inquiry", variant: "outline" },
  QUOTED: { label: "Quoted", variant: "outline" },
  CONFIRMED: { label: "Confirmed", variant: "default" },
  IN_PROGRESS: { label: "In Progress", variant: "secondary" },
  READY: { label: "Ready", variant: "default" },
  OUT_FOR_DELIVERY: { label: "Out for Delivery", variant: "default" },
  DELIVERED: { label: "Delivered", variant: "secondary" },
  COMPLETED: { label: "Completed", variant: "secondary" },
  CANCELLED: { label: "Cancelled", variant: "destructive" },
}

// ── Inline status badge with colour overrides ─────────────────────

function StatusBadge({ status }: { status: OrderStatus }) {
  const cfg = STATUS_CONFIG[status]

  const extraClass =
    status === "CONFIRMED" || status === "READY"
      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800"
      : status === "OUT_FOR_DELIVERY"
        ? "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800"
        : status === "DELIVERED" || status === "COMPLETED"
          ? "bg-slate-500/10 text-slate-600 dark:text-slate-400"
          : status === "IN_PROGRESS"
            ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800"
            : ""

  return (
    <Badge variant={cfg.variant} className={extraClass}>
      {cfg.label}
    </Badge>
  )
}

// ── Component ─────────────────────────────────────────────────────

interface RecentOrdersTableProps {
  orders: RecentOrderRow[]
}

export function RecentOrdersTable({ orders }: RecentOrdersTableProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base font-semibold">Recent Orders</CardTitle>
            <CardDescription>Latest confirmed &amp; active orders</CardDescription>
          </div>
          <Button variant="ghost" size="sm" asChild className="text-xs">
            <Link href="/orders">
              View all <ArrowRight className="ml-1 h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {orders.length === 0 ? (
          <div className="flex h-32 items-center justify-center">
            <p className="text-sm text-muted-foreground">No recent orders</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-b hover:bg-transparent">
                <TableHead className="pl-6 text-xs">Order</TableHead>
                <TableHead className="text-xs">Customer</TableHead>
                <TableHead className="text-xs">Status</TableHead>
                <TableHead className="text-xs">Event date</TableHead>
                <TableHead className="text-right text-xs">Amount</TableHead>
                <TableHead className="pr-6 text-right text-xs">Items</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => (
                <TableRow key={order.id} className="hover:bg-muted/30">
                  <TableCell className="pl-6 font-medium">
                    <Link href={`/orders/${order.id}`} className="text-sm hover:underline">
                      {order.orderNumber}
                    </Link>
                  </TableCell>
                  <TableCell className="text-sm">{order.customerName}</TableCell>
                  <TableCell>
                    <StatusBadge status={order.status} />
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {order.eventDate ? format(new Date(order.eventDate), "d MMM yyyy") : "—"}
                  </TableCell>
                  <TableCell className="text-right text-sm font-medium">
                    {order.totalAmount != null ? formatCurrency(order.totalAmount) : "—"}
                  </TableCell>
                  <TableCell className="pr-6 text-right text-sm text-muted-foreground">
                    {order.itemCount}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
