"use client"

import { useState, useMemo } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { MoreHorizontal, Pencil, Eye, X, Search } from "lucide-react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ConfirmDialog } from "@/components/shared/ConfirmDialog"
import {
  OrderStatusBadge,
  ORDER_STATUS_CONFIG,
} from "@/features/orders/components/OrderStatusBadge"
import { cancelOrderAction } from "@/features/orders/actions/order.actions"
import { formatCurrency } from "@/lib/utils/currency"
import { formatDate, formatRelative, isDueSoon, isOverdue } from "@/lib/utils/dates"
import type { OrderSummary } from "@/server/repositories/order.repository"
import type { OrderStatus } from "@prisma/client"
import { ORDER_STATUSES } from "@/features/orders/schemas/order.schema"

interface OrderTableProps {
  orders: OrderSummary[]
  isAdmin: boolean
}

export function OrderTable({ orders, isAdmin }: OrderTableProps) {
  const router = useRouter()
  const [search, setSearch] = useState("")
  const [statusFilter, setStatus] = useState<OrderStatus | "">("")
  const [cancelId, setCancelId] = useState<string | null>(null)
  const [cancelName, setCancelName] = useState("")
  const [cancelling, setCancelling] = useState(false)

  const filtered = useMemo(() => {
    let list = orders
    if (statusFilter) list = list.filter((o) => o.status === statusFilter)
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(
        (o) => o.orderNumber.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q)
      )
    }
    return list
  }, [orders, statusFilter, search])

  async function handleCancel() {
    if (!cancelId) return
    setCancelling(true)
    try {
      const result = await cancelOrderAction(cancelId)
      if (result.success) {
        toast.success("Order cancelled")
        router.refresh()
      } else {
        toast.error(result.error)
      }
    } finally {
      setCancelling(false)
      setCancelId(null)
    }
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search orders or customers…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          <Button
            variant={statusFilter === "" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setStatus("")}
          >
            All
          </Button>
          {(ORDER_STATUSES as unknown as OrderStatus[]).map((s) => (
            <Button
              key={s}
              variant={statusFilter === s ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setStatus(s === statusFilter ? "" : s)}
            >
              {ORDER_STATUS_CONFIG[s].label}
            </Button>
          ))}
        </div>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="rounded-lg border py-12 text-center text-sm text-muted-foreground">
          No orders found.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Event date</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Balance due</TableHead>
                <TableHead className="w-[40px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((order) => {
                const dueSoon = order.eventDate && isDueSoon(order.eventDate, 5)
                const overdue =
                  order.eventDate &&
                  isOverdue(order.eventDate) &&
                  order.status !== "COMPLETED" &&
                  order.status !== "CANCELLED" &&
                  order.status !== "DELIVERED"

                return (
                  <TableRow key={order.id}>
                    <TableCell>
                      <div>
                        <Link
                          href={`/orders/${order.id}`}
                          className="text-sm font-medium hover:underline"
                        >
                          {order.orderNumber}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {order.itemCount} item{order.itemCount !== 1 ? "s" : ""}
                        </p>
                      </div>
                    </TableCell>

                    <TableCell className="text-sm">{order.customerName}</TableCell>

                    <TableCell>
                      <OrderStatusBadge status={order.status} />
                    </TableCell>

                    <TableCell>
                      {order.eventDate ? (
                        <div>
                          <span className={`text-sm ${overdue ? "text-destructive" : ""}`}>
                            {formatDate(order.eventDate)}
                          </span>
                          {dueSoon && !overdue && (
                            <Badge
                              variant="outline"
                              className="ml-2 border-amber-300 text-xs text-amber-600"
                            >
                              Soon
                            </Badge>
                          )}
                          {overdue && (
                            <Badge
                              variant="outline"
                              className="ml-2 border-destructive/30 text-xs text-destructive"
                            >
                              Overdue
                            </Badge>
                          )}
                        </div>
                      ) : (
                        <span className="text-sm text-muted-foreground">—</span>
                      )}
                    </TableCell>

                    <TableCell className="text-right text-sm">
                      {order.totalAmount !== null ? formatCurrency(order.totalAmount) : "—"}
                    </TableCell>

                    <TableCell className="text-right text-sm">
                      {order.balanceDue !== null && order.balanceDue > 0 ? (
                        <span className="font-medium text-destructive">
                          {formatCurrency(order.balanceDue)}
                        </span>
                      ) : order.balanceDue === 0 ? (
                        <span className="text-xs text-emerald-600">Paid</span>
                      ) : (
                        "—"
                      )}
                    </TableCell>

                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild>
                            <Link href={`/orders/${order.id}`}>
                              <Eye className="mr-2 h-4 w-4" />
                              View
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link href={`/orders/${order.id}/edit`}>
                              <Pencil className="mr-2 h-4 w-4" />
                              Edit
                            </Link>
                          </DropdownMenuItem>
                          {isAdmin &&
                            order.status !== "CANCELLED" &&
                            order.status !== "COMPLETED" && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  className="text-destructive focus:text-destructive"
                                  onClick={() => {
                                    setCancelId(order.id)
                                    setCancelName(order.orderNumber)
                                  }}
                                >
                                  <X className="mr-2 h-4 w-4" />
                                  Cancel order
                                </DropdownMenuItem>
                              </>
                            )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <ConfirmDialog
        open={!!cancelId}
        onOpenChange={(open) => {
          if (!open) setCancelId(null)
        }}
        title="Cancel order?"
        description={`Order "${cancelName}" will be marked as cancelled. This can be reversed by changing the status.`}
        confirmLabel="Cancel order"
        onConfirm={handleCancel}
        isLoading={cancelling}
        variant="destructive"
      />
    </div>
  )
}
