"use client"

import { useState, useMemo } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { MoreHorizontal, Pencil, Eye, ArrowUpDown, Archive, RotateCcw, ChefHat } from "lucide-react"
import { toast } from "sonner"
import { formatRelative } from "@/lib/utils/dates"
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
import { archiveRecipeAction, restoreRecipeAction } from "@/features/recipes/actions/recipe.actions"
import type { RecipeSummary } from "@/server/repositories/recipe.repository"

interface RecipeTableProps {
  recipes: RecipeSummary[]
  categories: string[]
  isAdmin: boolean
}

type SortField = "name" | "category" | "servings" | "updatedAt"
type SortDir = "asc" | "desc"

export function RecipeTable({ recipes, categories, isAdmin }: RecipeTableProps) {
  const router = useRouter()

  const [search, setSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [showArchived, setShowArchived] = useState(false)
  const [sortField, setSortField] = useState<SortField>("name")
  const [sortDir, setSortDir] = useState<SortDir>("asc")
  const [archiveTarget, setArchiveTarget] = useState<RecipeSummary | null>(null)
  const [isArchiving, setIsArchiving] = useState(false)

  // ── Filter + sort ──────────────────────────────────────────────

  const filtered = useMemo(() => {
    let rows = recipes

    if (!showArchived) rows = rows.filter((r) => !r.isArchived)

    if (search.trim()) {
      const q = search.toLowerCase()
      rows = rows.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.category?.toLowerCase().includes(q) ||
          r.cakeType?.toLowerCase().includes(q) ||
          r.flavor?.toLowerCase().includes(q)
      )
    }

    if (categoryFilter !== "all") {
      rows = rows.filter((r) => r.category === categoryFilter)
    }

    rows = [...rows].sort((a, b) => {
      let cmp = 0
      if (sortField === "name") cmp = a.name.localeCompare(b.name)
      if (sortField === "category") cmp = (a.category ?? "").localeCompare(b.category ?? "")
      if (sortField === "servings") cmp = (a.servings ?? 0) - (b.servings ?? 0)
      if (sortField === "updatedAt") cmp = a.updatedAt.localeCompare(b.updatedAt)
      return sortDir === "asc" ? cmp : -cmp
    })

    return rows
  }, [recipes, search, categoryFilter, showArchived, sortField, sortDir])

  function toggleSort(field: SortField) {
    if (sortField === field) setSortDir((d) => (d === "asc" ? "desc" : "asc"))
    else {
      setSortField(field)
      setSortDir("asc")
    }
  }

  // ── Archive / restore ──────────────────────────────────────────

  async function handleArchive() {
    if (!archiveTarget) return
    setIsArchiving(true)
    try {
      const result = await archiveRecipeAction(archiveTarget.id)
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

  async function handleRestore(recipe: RecipeSummary) {
    const result = await restoreRecipeAction(recipe.id)
    if (result.success) {
      toast.success(`"${recipe.name}" restored`)
      router.refresh()
    } else {
      toast.error(result.error)
    }
  }

  const archivedCount = recipes.filter((r) => r.isArchived).length

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          placeholder="Search recipes…"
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

        {archivedCount > 0 && (
          <Button
            variant={showArchived ? "default" : "outline"}
            size="sm"
            onClick={() => setShowArchived((v) => !v)}
          >
            {showArchived ? "Hide archived" : `Show archived (${archivedCount})`}
          </Button>
        )}

        <p className="ml-auto text-sm text-muted-foreground">
          {filtered.length} of {recipes.length}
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
                  Recipe <ArrowUpDown className="h-3 w-3 opacity-50" />
                </button>
              </TableHead>
              <TableHead>
                <button
                  className="flex items-center gap-1 font-medium hover:text-foreground"
                  onClick={() => toggleSort("category")}
                >
                  Category <ArrowUpDown className="h-3 w-3 opacity-50" />
                </button>
              </TableHead>
              <TableHead className="hidden sm:table-cell">Cake type</TableHead>
              <TableHead className="hidden md:table-cell">
                <button
                  className="flex items-center gap-1 font-medium hover:text-foreground"
                  onClick={() => toggleSort("servings")}
                >
                  Servings <ArrowUpDown className="h-3 w-3 opacity-50" />
                </button>
              </TableHead>
              <TableHead className="hidden md:table-cell">Yield</TableHead>
              <TableHead className="hidden lg:table-cell">Ingredients</TableHead>
              <TableHead className="hidden lg:table-cell">
                <button
                  className="flex items-center gap-1 font-medium hover:text-foreground"
                  onClick={() => toggleSort("updatedAt")}
                >
                  Updated <ArrowUpDown className="h-3 w-3 opacity-50" />
                </button>
              </TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>

          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="h-32 text-center">
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <ChefHat className="h-8 w-8 opacity-30" />
                    {search || categoryFilter !== "all"
                      ? "No recipes match your filters"
                      : "No recipes yet — create one to get started"}
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((recipe) => (
                <TableRow key={recipe.id} className={recipe.isArchived ? "opacity-50" : undefined}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Link href={`/recipes/${recipe.id}`} className="font-medium hover:underline">
                        {recipe.name}
                      </Link>
                      {recipe.isArchived && (
                        <Badge variant="outline" className="text-xs text-muted-foreground">
                          Archived
                        </Badge>
                      )}
                    </div>
                    {recipe.flavor && (
                      <p className="text-xs text-muted-foreground">{recipe.flavor}</p>
                    )}
                  </TableCell>

                  <TableCell>
                    {recipe.category ? (
                      <Badge variant="secondary">{recipe.category}</Badge>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>

                  <TableCell className="hidden text-sm text-muted-foreground sm:table-cell">
                    {recipe.cakeType ?? "—"}
                  </TableCell>

                  <TableCell className="hidden text-sm md:table-cell">
                    {recipe.servings ?? "—"}
                  </TableCell>

                  <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                    {recipe.yieldQuantity} {recipe.yieldUnit}
                  </TableCell>

                  <TableCell className="hidden text-sm text-muted-foreground lg:table-cell">
                    {recipe.ingredientCount}
                  </TableCell>

                  <TableCell className="hidden text-xs text-muted-foreground lg:table-cell">
                    {formatRelative(recipe.updatedAt)}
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
                          <Link href={`/recipes/${recipe.id}`}>
                            <Eye className="mr-2 h-4 w-4" />
                            View
                          </Link>
                        </DropdownMenuItem>

                        {isAdmin && !recipe.isArchived && (
                          <DropdownMenuItem asChild>
                            <Link href={`/recipes/${recipe.id}/edit`}>
                              <Pencil className="mr-2 h-4 w-4" />
                              Edit
                            </Link>
                          </DropdownMenuItem>
                        )}

                        {isAdmin && (
                          <>
                            <DropdownMenuSeparator />
                            {recipe.isArchived ? (
                              <DropdownMenuItem onClick={() => handleRestore(recipe)}>
                                <RotateCcw className="mr-2 h-4 w-4" />
                                Restore
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem
                                className="text-destructive focus:text-destructive"
                                onClick={() => setArchiveTarget(recipe)}
                              >
                                <Archive className="mr-2 h-4 w-4" />
                                Archive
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

      <ConfirmDialog
        open={!!archiveTarget}
        onOpenChange={(open) => !open && setArchiveTarget(null)}
        title="Archive recipe?"
        description={
          archiveTarget
            ? `"${archiveTarget.name}" will be hidden from the active list. You can restore it at any time. Note: recipes linked to product variants cannot be archived.`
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
