"use client"

import { useState, useMemo } from "react"
import Link from "next/link"
import { Search, Eye, Truck } from "lucide-react"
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
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { MoreHorizontal } from "lucide-react"
import {
  DeliveryStatusBadge,
  DELIVERY_STATUS_CONFIG,
} from "@/features/deliveries/components/DeliveryStatusBadge"
import { formatCurrency } from "@/lib/utils/currency"
import { formatDate, formatDateTime, isDueSoon, isOverdue } from "@/lib/utils/dates"
import type { DeliverySummary } from "@/server/repositories/delivery.repository"
import type { DeliveryStatus } from "@prisma/client"
import { DELIVERY_STATUSES } from "@/features/deliveries/schemas/delivery.schema"

interface DeliveryTableProps {
  deliveries: DeliverySummary[]
  isAdmin: boolean
}

export function DeliveryTable({ deliveries, isAdmin }: DeliveryTableProps) {
  const [search, setSearch] = useState("")
  const [statusFilter, setStatus] = useState<DeliveryStatus | "">("")

  const filtered = useMemo(() => {
    let list = deliveries
    if (statusFilter) list = list.filter((d) => d.status === statusFilter)
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(
        (d) =>
          d.orderNumber.toLowerCase().includes(q) ||
          d.customerName.toLowerCase().includes(q) ||
          (d.driverName ?? "").toLowerCase().includes(q) ||
          (d.addressLine ?? "").toLowerCase().includes(q)
      )
    }
    return list
  }, [deliveries, statusFilter, search])

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by order, customer, or driver…"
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
          {(DELIVERY_STATUSES as unknown as DeliveryStatus[]).map((s) => (
            <Button
              key={s}
              variant={statusFilter === s ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setStatus(s === statusFilter ? "" : s)}
            >
              {DELIVERY_STATUS_CONFIG[s].label}
            </Button>
          ))}
        </div>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="rounded-lg border py-12 text-center text-sm text-muted-foreground">
          No deliveries found.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Scheduled</TableHead>
                <TableHead>Driver</TableHead>
                <TableHead>Address</TableHead>
                <TableHead className="text-right">Charge</TableHead>
                {isAdmin && <TableHead className="text-right">P&amp;L</TableHead>}
                <TableHead className="w-[40px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((d) => {
                const dueSoon = d.scheduledAt && isDueSoon(d.scheduledAt, 1)
                const overdue =
                  d.scheduledAt &&
                  isOverdue(d.scheduledAt) &&
                  d.status !== "DELIVERED" &&
                  d.status !== "FAILED"

                return (
                  <TableRow key={d.id}>
                    <TableCell>
                      <Link
                        href={`/deliveries/${d.id}`}
                        className="text-sm font-medium hover:underline"
                      >
                        {d.orderNumber}
                      </Link>
                    </TableCell>

                    <TableCell className="text-sm">{d.customerName}</TableCell>

                    <TableCell>
                      <DeliveryStatusBadge status={d.status} />
                    </TableCell>

                    <TableCell className="text-sm">
                      {d.scheduledAt ? (
                        <div>
                          <span className={overdue ? "text-destructive" : ""}>
                            {formatDateTime(d.scheduledAt)}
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
                              Late
                            </Badge>
                          )}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>

                    <TableCell className="text-sm">
                      {d.driverName ?? <span className="text-muted-foreground">—</span>}
                    </TableCell>

                    <TableCell className="max-w-[180px] truncate text-sm">
                      {d.addressLine ?? <span className="text-muted-foreground">—</span>}
                    </TableCell>

                    <TableCell className="text-right text-sm">
                      {formatCurrency(d.deliveryFee)}
                      {d.distanceKm !== null && (
                        <p className="text-xs text-muted-foreground">
                          {d.distanceKm.toFixed(1)} km
                        </p>
                      )}
                    </TableCell>

                    {isAdmin && (
                      <TableCell className="text-right text-sm">
                        {d.profitLoss !== null ? (
                          <span
                            className={d.profitLoss >= 0 ? "text-emerald-600" : "text-destructive"}
                          >
                            {d.profitLoss >= 0 ? "+" : ""}
                            {formatCurrency(d.profitLoss)}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                    )}

                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild>
                            <Link href={`/deliveries/${d.id}`}>
                              <Eye className="mr-2 h-4 w-4" />
                              View details
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link href={`/orders/${d.orderId}`}>
                              <Truck className="mr-2 h-4 w-4" />
                              View order
                            </Link>
                          </DropdownMenuItem>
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
    </div>
  )
}
