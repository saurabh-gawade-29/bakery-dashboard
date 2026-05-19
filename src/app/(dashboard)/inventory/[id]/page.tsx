import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ChevronLeft, Pencil } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { requireAuth } from "@/lib/auth/session"
import { can } from "@/lib/permissions/can"
import { formatCurrency } from "@/lib/utils/currency"
import { formatDate, formatRelative } from "@/lib/utils/dates"
import {
  getIngredient,
  getIngredientTransactions,
} from "@/features/inventory/queries/inventory.queries"
import { UNIT_LABELS, UNIT_ABBREV } from "@/features/inventory/schemas/inventory.schema"
import { StockTransactionHistory } from "@/features/inventory/components/StockTransactionHistory"
import { IngredientDetailClient } from "@/features/inventory/components/IngredientDetailClient"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const ingredient = await getIngredient(id)
  return { title: ingredient ? ingredient.name : "Ingredient" }
}

interface PageProps {
  params: Promise<{ id: string }>
  searchParams: Promise<{ txPage?: string }>
}

export default async function IngredientDetailPage({ params, searchParams }: PageProps) {
  const { id } = await params
  const { txPage } = await searchParams

  const user = await requireAuth()
  const isAdmin = user.role === "ADMIN"
  const showCostData = can(user, "read", "pricing")
  const canUpdate = can(user, "update", "inventory")

  const page = Math.max(1, parseInt(txPage ?? "1", 10) || 1)
  const TX_LIMIT = 25

  const [ingredient, { data: transactions, total: txTotal }] = await Promise.all([
    getIngredient(id),
    getIngredientTransactions(id, { page, limit: TX_LIMIT }),
  ])

  if (!ingredient) notFound()

  const unitAbbrev = UNIT_ABBREV[ingredient.unit as keyof typeof UNIT_ABBREV] ?? ingredient.unit
  const unitLabel = UNIT_LABELS[ingredient.unit as keyof typeof UNIT_LABELS] ?? ingredient.unit

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Breadcrumb */}
      <div>
        <Link
          href="/inventory"
          className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          Inventory
        </Link>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">{ingredient.name}</h1>
              {!ingredient.isActive && (
                <Badge variant="outline" className="text-muted-foreground">
                  Archived
                </Badge>
              )}
              {ingredient.isLowStock && ingredient.isActive && (
                <Badge variant="destructive">Low stock</Badge>
              )}
            </div>
            {ingredient.description && (
              <p className="mt-1 text-sm text-muted-foreground">{ingredient.description}</p>
            )}
          </div>

          <div className="flex shrink-0 gap-2">
            {canUpdate && ingredient.isActive && <IngredientDetailClient ingredient={ingredient} />}
            {isAdmin && ingredient.isActive && (
              <Button variant="outline" size="sm" asChild>
                <Link href={`/inventory/${id}/edit`}>
                  <Pencil className="mr-2 h-4 w-4" />
                  Edit
                </Link>
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Detail cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {/* Stock */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Current stock
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p
              className={`text-3xl font-bold ${
                ingredient.isLowStock && ingredient.isActive ? "text-destructive" : ""
              }`}
            >
              {ingredient.currentStock}{" "}
              <span className="text-lg font-normal text-muted-foreground">{unitAbbrev}</span>
            </p>
            {ingredient.lowStockThreshold > 0 && (
              <p className="mt-1 text-xs text-muted-foreground">
                Alert threshold: {ingredient.lowStockThreshold} {unitAbbrev}
              </p>
            )}
          </CardContent>
        </Card>

        {/* Cost (admins only) */}
        {showCostData && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Cost per unit
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{formatCurrency(ingredient.costPerUnit)}</p>
              <p className="mt-1 text-xs text-muted-foreground">per {unitAbbrev}</p>
            </CardContent>
          </Card>
        )}

        {/* Details */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Unit</span>
              <span>{unitLabel}</span>
            </div>
            {ingredient.category && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Category</span>
                <Badge variant="secondary">{ingredient.category}</Badge>
              </div>
            )}
            {ingredient.sku && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">SKU</span>
                <span className="font-mono text-xs">{ingredient.sku}</span>
              </div>
            )}
            {ingredient.supplier && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Supplier</span>
                <span>{ingredient.supplier.name}</span>
              </div>
            )}
            <Separator className="my-2" />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Added</span>
              <span>{formatDate(new Date(ingredient.createdAt))}</span>
            </div>
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Updated</span>
              <span title={formatDate(new Date(ingredient.updatedAt))}>
                {formatRelative(ingredient.updatedAt)}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Transaction history */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Stock history</CardTitle>
        </CardHeader>
        <CardContent>
          <StockTransactionHistory
            ingredientId={id}
            unit={ingredient.unit}
            transactions={transactions}
            total={txTotal}
            page={page}
            limit={TX_LIMIT}
            showCostData={showCostData}
          />
        </CardContent>
      </Card>
    </div>
  )
}
