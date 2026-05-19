"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ChevronLeft, ChevronRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatCurrency } from "@/lib/utils/currency"
import { formatDateTime } from "@/lib/utils/dates"
import { UNIT_ABBREV } from "@/features/inventory/schemas/inventory.schema"
import type { IngredientTransactionRow } from "@/server/repositories/ingredient.repository"
import type { IngredientTxType } from "@prisma/client"

const TX_TYPE_LABELS: Record<IngredientTxType, string> = {
  RESTOCK: "Restock",
  MANUAL_ADJUSTMENT: "Manual adj.",
  WASTAGE: "Wastage",
  ORDER_DEDUCTION: "Order",
  WRITE_OFF: "Write-off",
  OPENING_STOCK: "Opening",
  RETURN: "Return",
}

const TX_TYPE_VARIANT: Record<
  IngredientTxType,
  "default" | "secondary" | "destructive" | "outline"
> = {
  RESTOCK: "default",
  OPENING_STOCK: "secondary",
  RETURN: "secondary",
  MANUAL_ADJUSTMENT: "outline",
  WASTAGE: "destructive",
  WRITE_OFF: "destructive",
  ORDER_DEDUCTION: "outline",
}

interface StockTransactionHistoryProps {
  ingredientId: string
  unit: string
  transactions: IngredientTransactionRow[]
  total: number
  page: number
  limit: number
  showCostData: boolean
}

export function StockTransactionHistory({
  ingredientId,
  unit,
  transactions,
  total,
  page,
  limit,
  showCostData,
}: StockTransactionHistoryProps) {
  const router = useRouter()
  const totalPages = Math.ceil(total / limit)
  const unitAbbrev = UNIT_ABBREV[unit as keyof typeof UNIT_ABBREV] ?? unit

  function navigate(newPage: number) {
    const params = new URLSearchParams({ txPage: String(newPage) })
    router.push(`/inventory/${ingredientId}?${params.toString()}`)
  }

  if (transactions.length === 0 && page === 1) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">No stock transactions yet</p>
    )
  }

  return (
    <div className="space-y-3">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Type</TableHead>
            <TableHead className="text-right">Quantity</TableHead>
            <TableHead className="text-right">Before</TableHead>
            <TableHead className="text-right">After</TableHead>
            {showCostData && <TableHead className="text-right">Cost/unit</TableHead>}
            <TableHead>Reference</TableHead>
            <TableHead>By</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {transactions.map((tx) => {
            const delta = tx.stockAfter - tx.stockBefore
            const isPositive = delta > 0
            return (
              <TableRow key={tx.id}>
                <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                  {formatDateTime(new Date(tx.createdAt))}
                </TableCell>

                <TableCell>
                  <Badge variant={TX_TYPE_VARIANT[tx.type]} className="text-xs">
                    {TX_TYPE_LABELS[tx.type]}
                  </Badge>
                </TableCell>

                <TableCell className="text-right">
                  <span
                    className={
                      isPositive
                        ? "font-medium text-emerald-600 dark:text-emerald-400"
                        : "font-medium text-destructive"
                    }
                  >
                    {isPositive ? "+" : ""}
                    {delta.toFixed(3).replace(/\.?0+$/, "")} {unitAbbrev}
                  </span>
                </TableCell>

                <TableCell className="text-right text-sm text-muted-foreground">
                  {tx.stockBefore.toFixed(3).replace(/\.?0+$/, "")}
                </TableCell>

                <TableCell className="text-right text-sm">
                  {tx.stockAfter.toFixed(3).replace(/\.?0+$/, "")}
                </TableCell>

                {showCostData && (
                  <TableCell className="text-right text-sm text-muted-foreground">
                    {tx.costPerUnit != null ? formatCurrency(tx.costPerUnit) : "—"}
                  </TableCell>
                )}

                <TableCell className="max-w-[140px] truncate text-xs text-muted-foreground">
                  {tx.reference ?? tx.note ?? "—"}
                </TableCell>

                <TableCell className="text-xs text-muted-foreground">
                  {tx.performedBy?.name ?? (tx.orderId ? "Order system" : "—")}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            Page {page} of {totalPages} ({total} entries)
          </p>
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              disabled={page <= 1}
              onClick={() => navigate(page - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              disabled={page >= totalPages}
              onClick={() => navigate(page + 1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
