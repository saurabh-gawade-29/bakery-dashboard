import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ChevronLeft, Pencil, Archive, RotateCcw, Users, Package } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { requireAuth } from "@/lib/auth/session"
import { can } from "@/lib/permissions/can"
import { formatCurrency } from "@/lib/utils/currency"
import { formatDate } from "@/lib/utils/dates"
import { UNIT_ABBREV } from "@/features/inventory/schemas/inventory.schema"
import { getRecipe, getRecipeCostSettings } from "@/features/recipes/queries/recipe.queries"
import { computeRecipeCost } from "@/features/recipes/lib/recipe.calculations"
import { CostBreakdownCard } from "@/features/recipes/components/CostBreakdownCard"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const recipe = await getRecipe(id)
  return { title: recipe ? recipe.name : "Recipe" }
}

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function RecipeDetailPage({ params }: PageProps) {
  const { id } = await params

  const user = await requireAuth()
  const isAdmin = user.role === "ADMIN"
  const showCostData = can(user, "read", "pricing")

  const [recipe, costSettings] = await Promise.all([getRecipe(id), getRecipeCostSettings()])

  if (!recipe) notFound()

  const unitAbbrev = (u: string) => UNIT_ABBREV[u as keyof typeof UNIT_ABBREV] ?? u

  // Compute cost breakdown server-side (always fresh from current ingredient prices)
  const breakdown = computeRecipeCost(
    {
      estimatedLaborMinutes: recipe.estimatedLaborMinutes,
      decorationCost: recipe.decorationCost,
      packagingCost: recipe.packagingCost,
      utilitiesCost: recipe.utilitiesCost,
      overheadCost: recipe.overheadCost,
      targetMarginPct: recipe.targetMarginPct,
      targetMarkupPct: recipe.targetMarkupPct,
    },
    recipe.ingredients.map((ri) => ({
      ingredientId: ri.ingredientId,
      name: ri.name,
      quantity: ri.quantity,
      unit: ri.unit,
      costPerUnit: ri.costPerUnit,
    })),
    { hourlyLaborRate: costSettings.hourlyLaborRate }
  )

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* ── Breadcrumb + title row ─────────────────────────────── */}
      <div>
        <Link
          href="/recipes"
          className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          Recipes
        </Link>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">{recipe.name}</h1>
              {recipe.isArchived && (
                <Badge variant="outline" className="text-muted-foreground">
                  Archived
                </Badge>
              )}
              {recipe.version > 1 && (
                <Badge variant="secondary" className="text-xs">
                  v{recipe.version}
                </Badge>
              )}
            </div>
            {recipe.description && (
              <p className="mt-1 text-sm text-muted-foreground">{recipe.description}</p>
            )}
          </div>

          {isAdmin && (
            <div className="flex shrink-0 gap-2">
              {!recipe.isArchived && (
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/recipes/${id}/edit`}>
                    <Pencil className="mr-2 h-4 w-4" />
                    Edit
                  </Link>
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Overview cards ─────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Yield</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">
              {recipe.yieldQuantity}{" "}
              <span className="text-base font-normal text-muted-foreground">
                {recipe.yieldUnit}
              </span>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
              <Users className="h-4 w-4" /> Servings
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{recipe.servings ?? "—"}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
              <Package className="h-4 w-4" /> Ingredients
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{recipe.ingredients.length}</p>
          </CardContent>
        </Card>
      </div>

      {/* ── Cake details card ──────────────────────────────────── */}
      {(recipe.cakeType ||
        recipe.flavor ||
        recipe.size ||
        recipe.shape ||
        recipe.layers ||
        recipe.decorationType) && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Cake details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
              {recipe.cakeType && (
                <div className="flex justify-between sm:flex-col sm:gap-0.5">
                  <span className="text-xs text-muted-foreground">Type</span>
                  <span>{recipe.cakeType}</span>
                </div>
              )}
              {recipe.flavor && (
                <div className="flex justify-between sm:flex-col sm:gap-0.5">
                  <span className="text-xs text-muted-foreground">Flavour</span>
                  <span>{recipe.flavor}</span>
                </div>
              )}
              {recipe.decorationType && (
                <div className="flex justify-between sm:flex-col sm:gap-0.5">
                  <span className="text-xs text-muted-foreground">Decoration</span>
                  <span>{recipe.decorationType}</span>
                </div>
              )}
              {recipe.size && (
                <div className="flex justify-between sm:flex-col sm:gap-0.5">
                  <span className="text-xs text-muted-foreground">Size</span>
                  <span>{recipe.size}</span>
                </div>
              )}
              {recipe.shape && (
                <div className="flex justify-between sm:flex-col sm:gap-0.5">
                  <span className="text-xs text-muted-foreground">Shape</span>
                  <span>{recipe.shape}</span>
                </div>
              )}
              {recipe.layers && (
                <div className="flex justify-between sm:flex-col sm:gap-0.5">
                  <span className="text-xs text-muted-foreground">Layers</span>
                  <span>{recipe.layers}</span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Ingredients table ──────────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Ingredients</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {recipe.ingredients.length === 0 ? (
            <div className="flex h-24 items-center justify-center">
              <p className="text-sm text-muted-foreground">No ingredients added</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Ingredient</TableHead>
                  <TableHead className="text-right">Quantity</TableHead>
                  <TableHead>Unit</TableHead>
                  {showCostData && (
                    <>
                      <TableHead className="text-right">Cost / unit</TableHead>
                      <TableHead className="pr-6 text-right">Subtotal</TableHead>
                    </>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {breakdown.ingredientLines.map((line) => (
                  <TableRow key={line.ingredientId}>
                    <TableCell className="pl-6 font-medium">
                      <Link href={`/inventory/${line.ingredientId}`} className="hover:underline">
                        {line.name}
                      </Link>
                    </TableCell>
                    <TableCell className="text-right">{line.quantity}</TableCell>
                    <TableCell className="text-muted-foreground">{unitAbbrev(line.unit)}</TableCell>
                    {showCostData && (
                      <>
                        <TableCell className="text-right text-muted-foreground">
                          {formatCurrency(line.costPerUnit)}
                        </TableCell>
                        <TableCell className="pr-6 text-right font-medium">
                          {formatCurrency(line.subtotal)}
                        </TableCell>
                      </>
                    )}
                  </TableRow>
                ))}
              </TableBody>
              {showCostData && (
                <tfoot>
                  <tr className="border-t">
                    <td colSpan={3} />
                    <td className="py-3 text-right text-sm font-medium text-muted-foreground">
                      Ingredient total
                    </td>
                    <td className="py-3 pr-6 text-right text-sm font-bold">
                      {formatCurrency(breakdown.ingredientCost)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </Table>
          )}
        </CardContent>
      </Card>

      {/* ── Cost breakdown (ADMIN / pricing permission only) ───── */}
      {showCostData && <CostBreakdownCard breakdown={breakdown} />}

      {/* ── Notes ─────────────────────────────────────────────── */}
      {recipe.notes && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="whitespace-pre-wrap text-sm text-muted-foreground">{recipe.notes}</p>
          </CardContent>
        </Card>
      )}

      {/* ── Meta ──────────────────────────────────────────────── */}
      <Card>
        <CardContent className="py-3">
          <div className="flex flex-col gap-1 text-xs text-muted-foreground sm:flex-row sm:gap-6">
            <span>Created {formatDate(new Date(recipe.createdAt))}</span>
            <Separator orientation="vertical" className="hidden h-4 sm:block" />
            <span>Updated {formatDate(new Date(recipe.updatedAt))}</span>
            {recipe.category && (
              <>
                <Separator orientation="vertical" className="hidden h-4 sm:block" />
                <span>Category: {recipe.category}</span>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
