"use client"

import { useState, useMemo } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { MoreHorizontal, Pencil, Eye, Trash2, ArrowUpDown, RefreshCw } from "lucide-react"
import { toast } from "sonner"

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ConfirmDialog } from "@/components/shared/ConfirmDialog"
import { formatCurrency } from "@/lib/utils/currency"
import { formatDate, formatRelative } from "@/lib/utils/dates"
import { CATEGORY_LABELS, EXPENSE_CATEGORIES } from "@/features/expenses/schemas/expense.schema"
import { deleteExpenseAction } from "@/features/expenses/actions/expense.actions"
import type { ExpenseSummary } from "@/server/repositories/expense.repository"

interface ExpenseTableProps {
  expenses: ExpenseSummary[]
}

type SortField = "title" | "category" | "amount" | "expenseDate"
type SortDir = "asc" | "desc"

export function ExpenseTable({ expenses }: ExpenseTableProps) {
  const router = useRouter()

  const [search, setSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState<string>("all")
  const [sortField, setSortField] = useState<SortField>("expenseDate")
  const [sortDir, setSortDir] = useState<SortDir>("desc")
  const [deleteTarget, setDeleteTarget] = useState<ExpenseSummary | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const filtered = useMemo(() => {
    let rows = expenses

    if (search.trim()) {
      const q = search.toLowerCase()
      rows = rows.filter(
        (r) => r.title.toLowerCase().includes(q) || r.supplier?.name.toLowerCase().includes(q)
      )
    }

    if (categoryFilter !== "all") {
      rows = rows.filter((r) => r.category === categoryFilter)
    }

    rows = [...rows].sort((a, b) => {
      let cmp = 0
      if (sortField === "title") cmp = a.title.localeCompare(b.title)
      else if (sortField === "category") cmp = a.category.localeCompare(b.category)
      else if (sortField === "amount") cmp = a.amount - b.amount
      else if (sortField === "expenseDate")
        cmp = new Date(a.expenseDate).getTime() - new Date(b.expenseDate).getTime()
      return sortDir === "asc" ? cmp : -cmp
    })

    return rows
  }, [expenses, search, categoryFilter, sortField, sortDir])

  function toggleSort(field: SortField) {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"))
    } else {
      setSortField(field)
      setSortDir("asc")
    }
  }

  const totalFiltered = filtered.reduce((sum, r) => sum + r.amount, 0)

  async function handleDelete() {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      const result = await deleteExpenseAction(deleteTarget.id)
      if (result.success) {
        toast.success(`"${deleteTarget.title}" deleted`)
        router.refresh()
      } else {
        toast.error(result.error)
      }
    } finally {
      setIsDeleting(false)
      setDeleteTarget(null)
    }
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          placeholder="Search expenses…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="sm:max-w-xs"
        />

        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="sm:w-48">
            <SelectValue placeholder="All categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {EXPENSE_CATEGORIES.map((c) => (
              <SelectItem key={c} value={c}>
                {CATEGORY_LABELS[c]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <p className="ml-auto text-sm text-muted-foreground">
          {filtered.length} expense{filtered.length !== 1 ? "s" : ""} &middot;{" "}
          <span className="font-medium text-foreground">{formatCurrency(totalFiltered)}</span>
        </p>
      </div>

      {/* Table */}
      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>
                <button
                  className="flex items-center gap-1 font-medium hover:text-foreground"
                  onClick={() => toggleSort("title")}
                >
                  Title
                  <ArrowUpDown className="h-3 w-3 opacity-50" />
                </button>
              </TableHead>
              <TableHead>
                <button
                  className="flex items-center gap-1 font-medium hover:text-foreground"
                  onClick={() => toggleSort("category")}
                >
                  Category
                  <ArrowUpDown className="h-3 w-3 opacity-50" />
                </button>
              </TableHead>
              <TableHead>
                <button
                  className="flex items-center gap-1 font-medium hover:text-foreground"
                  onClick={() => toggleSort("amount")}
                >
                  Amount
                  <ArrowUpDown className="h-3 w-3 opacity-50" />
                </button>
              </TableHead>
              <TableHead>
                <button
                  className="flex items-center gap-1 font-medium hover:text-foreground"
                  onClick={() => toggleSort("expenseDate")}
                >
                  Date
                  <ArrowUpDown className="h-3 w-3 opacity-50" />
                </button>
              </TableHead>
              <TableHead className="hidden md:table-cell">Supplier</TableHead>
              <TableHead className="hidden text-xs lg:table-cell">Added</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>

          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                  {search || categoryFilter !== "all"
                    ? "No expenses match your filters"
                    : "No expenses yet — record one to get started"}
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((expense) => (
                <TableRow key={expense.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{expense.title}</span>
                      {expense.isRecurring && (
                        <RefreshCw
                          className="h-3.5 w-3.5 text-muted-foreground"
                          aria-label="Recurring"
                        />
                      )}
                    </div>
                  </TableCell>

                  <TableCell>
                    <Badge variant="secondary">{CATEGORY_LABELS[expense.category]}</Badge>
                  </TableCell>

                  <TableCell className="font-medium tabular-nums">
                    {formatCurrency(expense.amount)}
                  </TableCell>

                  <TableCell className="text-muted-foreground">
                    {formatDate(expense.expenseDate)}
                  </TableCell>

                  <TableCell className="hidden text-muted-foreground md:table-cell">
                    {expense.supplier?.name ?? "—"}
                  </TableCell>

                  <TableCell className="hidden text-xs text-muted-foreground lg:table-cell">
                    {formatRelative(expense.createdAt)}
                  </TableCell>

                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreHorizontal className="h-4 w-4" />
                          <span className="sr-only">Actions</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                          <Link href={`/expenses/${expense.id}`}>
                            <Eye className="mr-2 h-4 w-4" />
                            View
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link href={`/expenses/${expense.id}/edit`}>
                            <Pencil className="mr-2 h-4 w-4" />
                            Edit
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onClick={() => setDeleteTarget(expense)}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete expense?"
        description={
          deleteTarget
            ? `"${deleteTarget.title}" (${formatCurrency(deleteTarget.amount)}) will be permanently deleted.`
            : ""
        }
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={handleDelete}
        isLoading={isDeleting}
      />
    </div>
  )
}
