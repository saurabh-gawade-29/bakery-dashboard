import Link from "next/link"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatCurrency } from "@/lib/utils/currency"
import { formatDate } from "@/lib/utils/dates"
import type { CustomerOrderSummary } from "@/server/repositories/customer.repository"
import type { OrderStatus } from "@prisma/client"

// ─── Status config ────────────────────────────────────────────────

const STATUS_CONFIG: Record<OrderStatus, { label: string; className: string }> = {
  INQUIRY: {
    label: "Inquiry",
    className: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
  },
  QUOTED: {
    label: "Quoted",
    className: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  },
  CONFIRMED: {
    label: "Confirmed",
    className: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400",
  },
  IN_PROGRESS: {
    label: "In Progress",
    className: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  },
  READY: {
    label: "Ready",
    className: "bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400",
  },
  OUT_FOR_DELIVERY: {
    label: "Out for Delivery",
    className: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400",
  },
  DELIVERED: {
    label: "Delivered",
    className: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  },
  COMPLETED: {
    label: "Completed",
    className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  },
  CANCELLED: {
    label: "Cancelled",
    className: "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400",
  },
}

// ─── Component ────────────────────────────────────────────────────

interface CustomerOrderHistoryProps {
  orders: CustomerOrderSummary[]
  customerId: string
}

export function CustomerOrderHistory({
  orders,
  customerId: _customerId,
}: CustomerOrderHistoryProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-base">Order history</CardTitle>
        {orders.length > 0 && (
          <Link
            href={`/orders?customerId=${_customerId}`}
            className="text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            View all orders →
          </Link>
        )}
      </CardHeader>
      <CardContent className="p-0">
        {orders.length === 0 ? (
          <div className="flex h-24 items-center justify-center">
            <p className="text-sm text-muted-foreground">No orders yet</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-6">Order</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden sm:table-cell">Event date</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Items</TableHead>
                <TableHead className="pr-6 text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => {
                const statusCfg = STATUS_CONFIG[order.status]
                return (
                  <TableRow key={order.id}>
                    <TableCell className="pl-6">
                      <Link
                        href={`/orders/${order.id}`}
                        className="font-mono text-sm font-medium hover:underline"
                      >
                        {order.orderNumber}
                      </Link>
                      <p className="text-xs text-muted-foreground">{formatDate(order.createdAt)}</p>
                    </TableCell>

                    <TableCell>
                      <Badge className={`border-0 text-xs font-medium ${statusCfg.className}`}>
                        {statusCfg.label}
                      </Badge>
                    </TableCell>

                    <TableCell className="hidden text-sm text-muted-foreground sm:table-cell">
                      {order.eventDate ? formatDate(order.eventDate) : "—"}
                    </TableCell>

                    <TableCell className="hidden text-right text-sm text-muted-foreground sm:table-cell">
                      {order.itemCount}
                    </TableCell>

                    <TableCell className="pr-6 text-right text-sm font-medium">
                      {order.totalAmount != null ? formatCurrency(order.totalAmount) : "—"}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
