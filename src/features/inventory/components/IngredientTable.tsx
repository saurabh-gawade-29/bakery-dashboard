"use client"

import { useState, useMemo } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  MoreHorizontal,
  Pencil,
  Eye,
  ArrowUpDown,
  PackageMinus,
  Archive,
  RotateCcw,
  AlertTriangle,
} from "lucide-react"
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
import { formatRelative } from "@/lib/utils/dates"
import { UNIT_ABBREV } from "@/features/inventory/schemas/inventory.schema"
import {
  archiveIngredientAction,
  restoreIngredientAction,
} from "@/features/inventory/actions/inventory.actions"
import type { IngredientSummary } from "@/server/repositories/ingredient.repository"
import type { Role } from "@prisma/client"

interface IngredientTableProps {
  ingredients: IngredientSummary[]
  categories: string[]
  userRole: Role
  showCostData: boolean
  onAdjustStock: (ingredient: IngredientSummary) => void
}

type SortField = "name" | "category" | "currentStock" | "costPerUnit"
type SortDir = "asc" | "desc"

export function IngredientTable({
  ingredients,
  categories,
  userRole,
  showCostData,
  onAdjustStock,
}: IngredientTableProps) {
  const router = useRouter()
  const isAdmin = userRole === "ADMIN"

  const [search, setSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState<string>("all")
  const [lowStockOnly, setLowStockOnly] = useState(false)
  const [sortField, setSortField] = useState<SortField>("name")
  const [sortDir, setSortDir] = useState<SortDir>("asc")
  const [archiveTarget, setArchiveTarget] = useState<IngredientSummary | null>(null)
  const [isArchiving, setIsArchiving] = useState(false)

  // ── Client-side filter + sort ──────────────────────────────────

  const filtered = useMemo(() => {
    let rows = ingredients

    if (search.trim()) {
      const q = search.toLowerCase()
      rows = rows.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.category?.toLowerCase().includes(q) ||
          r.sku?.toLowerCase().includes(q)
      )
    }

    if (categoryFilter !== "all") {
      rows = rows.filter((r) => r.category === categoryFilter)
    }

    if (lowStockOnly) {
      rows = rows.filter((r) => r.isLowStock)
    }

    rows = [...rows].sort((a, b) => {
      let cmp = 0
      if (sortField === "name") cmp = a.name.localeCompare(b.name)
      else if (sortField === "category") cmp = (a.category ?? "").localeCompare(b.category ?? "")
      else if (sortField === "currentStock") cmp = a.currentStock - b.currentStock
      else if (sortField === "costPerUnit") cmp = a.costPerUnit - b.costPerUnit
      return sortDir === "asc" ? cmp : -cmp
    })

    return rows
  }, [ingredients, search, categoryFilter, lowStockOnly, sortField, sortDir])

  function toggleSort(field: SortField) {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"))
    } else {
      setSortField(field)
      setSortDir("asc")
    }
  }

  // ── Archive / restore ──────────────────────────────────────────

  async function handleArchive() {
    if (!archiveTarget) return
    setIsArchiving(true)
    try {
      const result = await archiveIngredientAction(archiveTarget.id)
      if (result.success) {
        toast.success(`"${archiveTarget.name}" archived`)
        router.refresh()
      } else {
        toast.error(result.error)
      }
    } finally {
      setIsArchiving(false)
      setArchiveTarget(null)
    }
  }

  async function handleRestore(ingredient: IngredientSummary) {
    const result = await restoreIngredientAction(ingredient.id)
    if (result.success) {
      toast.success(`"${ingredient.name}" restored`)
      router.refresh()
    } else {
      toast.error(result.error)
    }
  }

  const lowStockCount = ingredients.filter((r) => r.isLowStock && r.isActive).length

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          placeholder="Search by name, category, or SKU…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="sm:max-w-xs"
        />

        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="sm:w-44">
            <SelectValue placeholder="All categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {lowStockCount > 0 && (
          <Button
            variant={lowStockOnly ? "default" : "outline"}
            size="sm"
            onClick={() => setLowStockOnly((v) => !v)}
            className="gap-2"
          >
            <AlertTriangle className="h-4 w-4" />
            Low stock
            <Badge variant={lowStockOnly ? "secondary" : "destructive"} className="ml-1 px-1.5">
              {lowStockCount}
            </Badge>
          </Button>
        )}

        <p className="ml-auto text-sm text-muted-foreground">
          {filtered.length} of {ingredients.length}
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
                  onClick={() => toggleSort("name")}
                >
                  Ingredient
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
                  onClick={() => toggleSort("currentStock")}
                >
                  Stock
                  <ArrowUpDown className="h-3 w-3 opacity-50" />
                </button>
              </TableHead>
              {showCostData && (
                <TableHead>
                  <button
                    className="flex items-center gap-1 font-medium hover:text-foreground"
                    onClick={() => toggleSort("costPerUnit")}
                  >
                    Cost / unit
                    <ArrowUpDown className="h-3 w-3 opacity-50" />
                  </button>
                </TableHead>
              )}
              <TableHead>Supplier</TableHead>
              <TableHead className="hidden text-xs lg:table-cell">Updated</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>

          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={showCostData ? 7 : 6}
                  className="h-32 text-center text-muted-foreground"
                >
                  {search || categoryFilter !== "all" || lowStockOnly
                    ? "No ingredients match your filters"
                    : "No ingredients yet — add one to get started"}
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((ingredient) => (
                <TableRow
                  key={ingredient.id}
                  className={!ingredient.isActive ? "opacity-50" : undefined}
                >
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{ingredient.name}</span>
                      {ingredient.isLowStock && ingredient.isActive && (
                        <Badge variant="destructive" className="gap-1 px-1.5 py-0 text-xs">
                          <AlertTriangle className="h-3 w-3" />
                          Low
                        </Badge>
                      )}
                      {!ingredient.isActive && (
                        <Badge variant="outline" className="text-xs text-muted-foreground">
                          Archived
                        </Badge>
                      )}
                      {ingredient.sku && (
                        <span className="text-xs text-muted-foreground">{ingredient.sku}</span>
                      )}
                    </div>
                  </TableCell>

                  <TableCell>
                    {ingredient.category ? (
                      <Badge variant="secondary">{ingredient.category}</Badge>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>

                  <TableCell>
                    <span
                      className={
                        ingredient.isLowStock && ingredient.isActive
                          ? "font-medium text-destructive"
                          : ""
                      }
                    >
                      {ingredient.currentStock}{" "}
                      <span className="text-xs text-muted-foreground">
                        {UNIT_ABBREV[ingredient.unit as keyof typeof UNIT_ABBREV] ??
                          ingredient.unit}
                      </span>
                    </span>
                    {ingredient.lowStockThreshold > 0 && (
                      <p className="text-xs text-muted-foreground">
                        alert at {ingredient.lowStockThreshold}
                      </p>
                    )}
                  </TableCell>

                  {showCostData && <TableCell>{formatCurrency(ingredient.costPerUnit)}</TableCell>}

                  <TableCell>
                    {ingredient.supplier?.name ?? <span className="text-muted-foreground">—</span>}
                  </TableCell>

                  <TableCell className="hidden text-xs text-muted-foreground lg:table-cell">
                    {formatRelative(ingredient.updatedAt)}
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
                          <Link href={`/inventory/${ingredient.id}`}>
                            <Eye className="mr-2 h-4 w-4" />
                            View details
                          </Link>
                        </DropdownMenuItem>

                        {isAdmin && ingredient.isActive && (
                          <DropdownMenuItem asChild>
                            <Link href={`/inventory/${ingredient.id}/edit`}>
                              <Pencil className="mr-2 h-4 w-4" />
                              Edit
                            </Link>
                          </DropdownMenuItem>
                        )}

                        {ingredient.isActive && (
                          <DropdownMenuItem onClick={() => onAdjustStock(ingredient)}>
                            <PackageMinus className="mr-2 h-4 w-4" />
                            Adjust stock
                          </DropdownMenuItem>
                        )}

                        {isAdmin && (
                          <>
                            <DropdownMenuSeparator />
                            {ingredient.isActive ? (
                              <DropdownMenuItem
                                className="text-destructive focus:text-destructive"
                                onClick={() => setArchiveTarget(ingredient)}
                              >
                                <Archive className="mr-2 h-4 w-4" />
                                Archive
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem onClick={() => handleRestore(ingredient)}>
                                <RotateCcw className="mr-2 h-4 w-4" />
                                Restore
                              </DropdownMenuItem>
                            )}
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Archive confirmation */}
      <ConfirmDialog
        open={!!archiveTarget}
        onOpenChange={(open) => !open && setArchiveTarget(null)}
        title="Archive ingredient?"
        description={
          archiveTarget
            ? `"${archiveTarget.name}" will be hidden from the active list. You can restore it at any time.`
            : ""
        }
        confirmLabel="Archive"
        variant="destructive"
        onConfirm={handleArchive}
        isLoading={isArchiving}
      />
    </div>
  )
}
