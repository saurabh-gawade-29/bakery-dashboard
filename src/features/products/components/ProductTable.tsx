"use client"

import { useState, useMemo } from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import {
  MoreHorizontal,
  Pencil,
  Eye,
  ArrowUpDown,
  Archive,
  RotateCcw,
  Package,
  LayoutGrid,
  List,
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
import { ProductCard } from "@/features/products/components/ProductCard"
import { formatCurrency } from "@/lib/utils/currency"
import { formatRelative } from "@/lib/utils/dates"
import {
  archiveProductAction,
  restoreProductAction,
} from "@/features/products/actions/product.actions"
import type { ProductSummary } from "@/server/repositories/product.repository"

interface ProductTableProps {
  products: ProductSummary[]
  categories: string[]
  isAdmin: boolean
}

type SortField = "name" | "category" | "updatedAt" | "variantCount"
type SortDir = "asc" | "desc"
type ViewMode = "table" | "grid"

export function ProductTable({ products, categories, isAdmin }: ProductTableProps) {
  const router = useRouter()

  const [search, setSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [showArchived, setShowArchived] = useState(false)
  const [sortField, setSortField] = useState<SortField>("name")
  const [sortDir, setSortDir] = useState<SortDir>("asc")
  const [viewMode, setViewMode] = useState<ViewMode>("table")
  const [archiveTarget, setArchiveTarget] = useState<ProductSummary | null>(null)
  const [isArchiving, setIsArchiving] = useState(false)

  const archivedCount = products.filter((p) => p.isArchived).length

  // ── Filter + sort ──────────────────────────────────────────────

  const filtered = useMemo(() => {
    let rows = products

    if (!showArchived) rows = rows.filter((p) => !p.isArchived)

    if (search.trim()) {
      const q = search.toLowerCase()
      rows = rows.filter(
        (p) => p.name.toLowerCase().includes(q) || (p.category ?? "").toLowerCase().includes(q)
      )
    }

    if (categoryFilter !== "all") {
      rows = rows.filter((p) => p.category === categoryFilter)
    }

    return [...rows].sort((a, b) => {
      let cmp = 0
      switch (sortField) {
        case "name":
          cmp = a.name.localeCompare(b.name)
          break
        case "category":
          cmp = (a.category ?? "").localeCompare(b.category ?? "")
          break
        case "updatedAt":
          cmp = a.updatedAt.localeCompare(b.updatedAt)
          break
        case "variantCount":
          cmp = a.variantCount - b.variantCount
          break
      }
      return sortDir === "asc" ? cmp : -cmp
    })
  }, [products, search, categoryFilter, showArchived, sortField, sortDir])

  function toggleSort(field: SortField) {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"))
    } else {
      setSortField(field)
      setSortDir("asc")
    }
  }

  async function handleArchive() {
    if (!archiveTarget) return
    setIsArchiving(true)
    try {
      const result = await archiveProductAction(archiveTarget.id)
      if (result.success) {
        toast.success("Product archived")
        router.refresh()
      } else {
        toast.error(result.error)
      }
    } finally {
      setIsArchiving(false)
      setArchiveTarget(null)
    }
  }

  async function handleRestore(id: string) {
    const result = await restoreProductAction(id)
    if (result.success) {
      toast.success("Product restored")
      router.refresh()
    } else {
      toast.error(result.error)
    }
  }

  // ── Price range label ──────────────────────────────────────────

  function priceLabel(p: ProductSummary) {
    if (!p.priceRange) return <span className="text-xs text-muted-foreground">—</span>
    if (p.priceRange.min === p.priceRange.max) return formatCurrency(p.priceRange.min)
    return `${formatCurrency(p.priceRange.min)} – ${formatCurrency(p.priceRange.max)}`
  }

  // ── Toolbar ────────────────────────────────────────────────────

  const toolbar = (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-1 gap-2">
        <Input
          placeholder="Search products…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />

        {categories.length > 0 && (
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-44">
              <SelectValue placeholder="Category" />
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
        )}
      </div>

      <div className="flex items-center gap-2">
        {archivedCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowArchived((s) => !s)}
            className="text-xs"
          >
            {showArchived ? "Hide archived" : `Show archived (${archivedCount})`}
          </Button>
        )}

        {/* View toggle */}
        <div className="flex rounded-md border">
          <button
            type="button"
            onClick={() => setViewMode("table")}
            className={`flex h-8 w-8 items-center justify-center rounded-l-md transition-colors ${
              viewMode === "table"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted"
            }`}
            aria-label="Table view"
          >
            <List className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            className={`flex h-8 w-8 items-center justify-center rounded-r-md transition-colors ${
              viewMode === "grid"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted"
            }`}
            aria-label="Grid view"
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )

  // ── Empty state ────────────────────────────────────────────────

  const emptyState = (
    <div className="flex h-48 flex-col items-center justify-center gap-2 text-center">
      <Package className="h-10 w-10 text-muted-foreground/30" />
      <p className="text-sm text-muted-foreground">
        {search || categoryFilter !== "all"
          ? "No products match your search."
          : "No products yet. Create your first product to get started."}
      </p>
    </div>
  )

  // ── Shared action menu ─────────────────────────────────────────

  function ActionMenu({ product }: { product: ProductSummary }) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <MoreHorizontal className="h-4 w-4" />
            <span className="sr-only">Actions</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild>
            <Link href={`/products/${product.id}`}>
              <Eye className="mr-2 h-4 w-4" /> View
            </Link>
          </DropdownMenuItem>
          {isAdmin && !product.isArchived && (
            <DropdownMenuItem asChild>
              <Link href={`/products/${product.id}/edit`}>
                <Pencil className="mr-2 h-4 w-4" /> Edit
              </Link>
            </DropdownMenuItem>
          )}
          {isAdmin && (
            <>
              <DropdownMenuSeparator />
              {product.isArchived ? (
                <DropdownMenuItem onClick={() => handleRestore(product.id)}>
                  <RotateCcw className="mr-2 h-4 w-4" /> Restore
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem
                  className="text-destructive focus:text-destructive"
                  onClick={() => setArchiveTarget(product)}
                >
                  <Archive className="mr-2 h-4 w-4" /> Archive
                </DropdownMenuItem>
              )}
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    )
  }

  return (
    <div className="space-y-4">
      {toolbar}

      {/* ── Grid view ──────────────────────────────────────── */}
      {viewMode === "grid" &&
        (filtered.length === 0 ? (
          emptyState
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((p) => (
              <div key={p.id} className="relative">
                <ProductCard product={p} isAdmin={isAdmin} />
                {isAdmin && (
                  <div className="absolute right-2 top-2 z-10">
                    <ActionMenu product={p} />
                  </div>
                )}
              </div>
            ))}
          </div>
        ))}

      {/* ── Table view ─────────────────────────────────────── */}
      {viewMode === "table" && (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12 pl-4" />
                <TableHead>
                  <button
                    type="button"
                    className="flex items-center gap-1 hover:text-foreground"
                    onClick={() => toggleSort("name")}
                  >
                    Product <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead className="hidden sm:table-cell">
                  <button
                    type="button"
                    className="flex items-center gap-1 hover:text-foreground"
                    onClick={() => toggleSort("category")}
                  >
                    Category <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead className="text-right">
                  <button
                    type="button"
                    className="ml-auto flex items-center gap-1 hover:text-foreground"
                    onClick={() => toggleSort("variantCount")}
                  >
                    Variants <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead className="hidden text-right md:table-cell">Price range</TableHead>
                <TableHead className="hidden text-xs lg:table-cell">Updated</TableHead>
                <TableHead className="pr-4 text-right">Status</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-48 text-center text-muted-foreground">
                    {search || categoryFilter !== "all"
                      ? "No products match your search."
                      : "No products yet."}
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((p) => (
                  <TableRow key={p.id} className={p.isArchived ? "opacity-60" : ""}>
                    {/* Thumbnail */}
                    <TableCell className="pl-4">
                      <div className="h-10 w-10 overflow-hidden rounded-md bg-muted">
                        {p.imageUrl ? (
                          <Image
                            src={p.imageUrl}
                            alt={p.name}
                            width={40}
                            height={40}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center">
                            <Package className="h-5 w-5 text-muted-foreground/40" />
                          </div>
                        )}
                      </div>
                    </TableCell>

                    <TableCell>
                      <Link href={`/products/${p.id}`} className="font-medium hover:underline">
                        {p.name}
                      </Link>
                    </TableCell>

                    <TableCell className="hidden text-sm text-muted-foreground sm:table-cell">
                      {p.category ?? "—"}
                    </TableCell>

                    <TableCell className="text-right text-sm">
                      {p.activeVariantCount}
                      {p.variantCount !== p.activeVariantCount && (
                        <span className="text-xs text-muted-foreground">/{p.variantCount}</span>
                      )}
                    </TableCell>

                    <TableCell className="hidden text-right text-sm font-medium md:table-cell">
                      {priceLabel(p)}
                    </TableCell>

                    <TableCell className="hidden text-xs text-muted-foreground lg:table-cell">
                      {formatRelative(p.updatedAt)}
                    </TableCell>

                    <TableCell className="pr-4 text-right">
                      {p.isArchived ? (
                        <Badge variant="outline" className="text-xs text-muted-foreground">
                          Archived
                        </Badge>
                      ) : p.isActive ? (
                        <Badge
                          variant="secondary"
                          className="bg-emerald-100 text-xs text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                        >
                          Active
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="text-xs">
                          Inactive
                        </Badge>
                      )}
                    </TableCell>

                    <TableCell>
                      <ActionMenu product={p} />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {/* ── Archive confirm dialog ─────────────────────────── */}
      <ConfirmDialog
        open={archiveTarget !== null}
        onOpenChange={(open) => {
          if (!open) setArchiveTarget(null)
        }}
        title="Archive product?"
        description={`"${archiveTarget?.name}" will be hidden from order creation. This can be undone later.`}
        confirmLabel="Archive"
        onConfirm={handleArchive}
        isLoading={isArchiving}
      />
    </div>
  )
}
