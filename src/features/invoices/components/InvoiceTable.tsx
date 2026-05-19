"use client"

import { useState } from "react"
import Link from "next/link"
import { FileText, ExternalLink } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { InvoiceStatusBadge } from "@/features/invoices/components/InvoiceStatusBadge"
import { formatCurrency } from "@/lib/utils/currency"
import { formatDate, isOverdue } from "@/lib/utils/dates"
import type { InvoiceSummary } from "@/features/invoices/queries/invoice.queries"
import type { InvoiceStatus } from "@prisma/client"

const STATUS_FILTERS: Array<{ label: string; value: InvoiceStatus | "ALL" }> = [
  { label: "All", value: "ALL" },
  { label: "Draft", value: "DRAFT" },
  { label: "Issued", value: "ISSUED" },
  { label: "Partial", value: "PARTIALLY_PAID" },
  { label: "Paid", value: "PAID" },
  { label: "Overdue", value: "OVERDUE" },
  { label: "Void", value: "VOID" },
]

interface InvoiceTableProps {
  invoices: InvoiceSummary[]
  isAdmin: boolean
}

export function InvoiceTable({ invoices, isAdmin }: InvoiceTableProps) {
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<InvoiceStatus | "ALL">("ALL")

  const filtered = invoices.filter((inv) => {
    if (statusFilter !== "ALL" && inv.status !== statusFilter) return false
    if (search) {
      const q = search.toLowerCase()
      return (
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.orderNumber.toLowerCase().includes(q) ||
        inv.customerName.toLowerCase().includes(q)
      )
    }
    return true
  })

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          placeholder="Search invoices…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="sm:max-w-xs"
        />
        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => setStatusFilter(f.value)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                statusFilter === f.value
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed py-12 text-center text-sm text-muted-foreground">
          <FileText className="mx-auto mb-2 h-8 w-8 opacity-30" />
          No invoices found.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice #</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Order</TableHead>
                <TableHead>Issued</TableHead>
                <TableHead>Due</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Balance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((inv) => {
                const overdue =
                  inv.dueDate &&
                  isOverdue(new Date(inv.dueDate)) &&
                  inv.status !== "PAID" &&
                  inv.status !== "VOID"
                return (
                  <TableRow key={inv.id} className="group">
                    <TableCell>
                      <Link
                        href={`/invoices/${inv.id}`}
                        className="flex items-center gap-1 text-sm font-medium hover:underline"
                      >
                        {inv.invoiceNumber}
                        <ExternalLink className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-50" />
                      </Link>
                    </TableCell>
                    <TableCell className="text-sm">{inv.customerName}</TableCell>
                    <TableCell>
                      <Link
                        href={`/orders/${inv.orderId}`}
                        className="text-sm text-muted-foreground hover:underline"
                      >
                        {inv.orderNumber}
                      </Link>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDate(new Date(inv.issuedAt))}
                    </TableCell>
                    <TableCell className="text-sm">
                      {inv.dueDate ? (
                        <span
                          className={
                            overdue ? "font-medium text-destructive" : "text-muted-foreground"
                          }
                        >
                          {formatDate(new Date(inv.dueDate))}
                          {overdue && (
                            <Badge
                              variant="outline"
                              className="ml-1.5 border-destructive/50 text-[10px] text-destructive"
                            >
                              Overdue
                            </Badge>
                          )}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <InvoiceStatusBadge status={inv.status} />
                    </TableCell>
                    <TableCell className="text-right text-sm font-medium">
                      {formatCurrency(inv.totalAmount)}
                    </TableCell>
                    <TableCell className="text-right text-sm">
                      {inv.balanceDue === 0 ? (
                        <span className="font-medium text-emerald-600">Paid</span>
                      ) : (
                        <span
                          className={
                            inv.status === "VOID"
                              ? "text-muted-foreground line-through"
                              : "font-medium"
                          }
                        >
                          {formatCurrency(inv.balanceDue)}
                        </span>
                      )}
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
