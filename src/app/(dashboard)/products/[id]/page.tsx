import type { Metadata } from "next"
import Link from "next/link"
import Image from "next/image"
import { notFound } from "next/navigation"
import {
  ChevronLeft,
  Pencil,
  Archive,
  RotateCcw,
  Package,
  Tag,
  TrendingUp,
  Layers,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { requireAuth } from "@/lib/auth/session"
import { can } from "@/lib/permissions/can"
import { formatCurrency } from "@/lib/utils/currency"
import { formatDate } from "@/lib/utils/dates"
import { getProduct } from "@/features/products/queries/product.queries"
import type { VariantSummary } from "@/server/repositories/product.repository"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const product = await getProduct(id)
  return { title: product ? product.name : "Product" }
}

interface PageProps {
  params: Promise<{ id: string }>
}

// ─── Pricing mode label ───────────────────────────────────────────

function pricingLabel(v: VariantSummary): string {
  if (v.pricingMode === "MANUAL") return "Manual"
  if (v.pricingMode === "MARKUP") return `${v.markupPct ?? 40}% markup`
  return `${v.targetMarginPct ?? 30}% margin`
}

export default async function ProductDetailPage({ params }: PageProps) {
  const { id } = await params
  const user = await requireAuth()
  const isAdmin = user.role === "ADMIN"
  const showCostData = can(user, "read", "pricing")

  const product = await getProduct(id)
  if (!product) notFound()

  const activeVariants = product.variants.filter((v) => v.isActive)

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* ── Breadcrumb + title row ─────────────────────────────── */}
      <div>
        <Link
          href="/products"
          className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          Products
        </Link>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">{product.name}</h1>
              {product.isArchived && (
                <Badge variant="outline" className="text-muted-foreground">
                  Archived
                </Badge>
              )}
              {!product.isActive && !product.isArchived && (
                <Badge variant="secondary">Inactive</Badge>
              )}
            </div>
            {product.category && (
              <p className="mt-1 text-sm text-muted-foreground">{product.category}</p>
            )}
            {product.description && (
              <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{product.description}</p>
            )}
          </div>

          {isAdmin && (
            <div className="flex shrink-0 gap-2">
              {!product.isArchived && (
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/products/${id}/edit`}>
                    <Pencil className="mr-2 h-4 w-4" />
                    Edit
                  </Link>
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Hero image ────────────────────────────────────────────── */}
      {product.imageUrl && (
        <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-muted sm:aspect-[3/1]">
          <Image src={product.imageUrl} alt={product.name} fill className="object-cover" priority />
        </div>
      )}

      {/* ── Overview cards ─────────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
              <Layers className="h-4 w-4" /> Variants
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">
              {activeVariants.length}
              {product.variants.length !== activeVariants.length && (
                <span className="ml-1 text-base font-normal text-muted-foreground">
                  / {product.variants.length}
                </span>
              )}
            </p>
            <p className="text-xs text-muted-foreground">active</p>
          </CardContent>
        </Card>

        {showCostData &&
          product.variants.some((v) => v.computedPrice != null) &&
          (() => {
            const prices = product.variants
              .filter((v) => v.isActive && v.computedPrice != null)
              .map((v) => v.computedPrice as number)
            const min = Math.min(...prices)
            const max = Math.max(...prices)
            return (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Price range
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">
                    {min === max ? formatCurrency(min) : formatCurrency(min)}
                  </p>
                  {min !== max && (
                    <p className="text-xs text-muted-foreground">to {formatCurrency(max)}</p>
                  )}
                </CardContent>
              </Card>
            )
          })()}

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Status</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">
              {product.isArchived ? "Archived" : product.isActive ? "Active" : "Inactive"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* ── Variants ─────────────────────────────────────────────────── */}
      <div className="space-y-3">
        <h2 className="text-base font-semibold">Variants</h2>

        {product.variants.length === 0 ? (
          <Card>
            <CardContent className="flex h-24 items-center justify-center">
              <p className="text-sm text-muted-foreground">No variants added</p>
            </CardContent>
          </Card>
        ) : (
          product.variants.map((v) => (
            <Card key={v.id} className={!v.isActive ? "opacity-60" : ""}>
              <CardContent className="py-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  {/* Left: label + badges */}
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{v.label}</span>
                      {!v.isActive && (
                        <Badge variant="secondary" className="text-xs">
                          Inactive
                        </Badge>
                      )}
                      {v.flavor && (
                        <Badge variant="outline" className="text-xs">
                          {v.flavor}
                        </Badge>
                      )}
                      {v.size && (
                        <Badge variant="outline" className="text-xs">
                          {v.size}
                        </Badge>
                      )}
                      {v.sku && (
                        <span className="font-mono text-xs text-muted-foreground">{v.sku}</span>
                      )}
                    </div>

                    {v.description && (
                      <p className="text-sm text-muted-foreground">{v.description}</p>
                    )}

                    {v.recipeName && (
                      <p className="text-xs text-muted-foreground">
                        Recipe:{" "}
                        <Link href={`/recipes/${v.recipeId}`} className="hover:underline">
                          {v.recipeName}
                        </Link>
                        {v.recipeMultiplier !== 1 && <span> ×{v.recipeMultiplier}</span>}
                      </p>
                    )}
                  </div>

                  {/* Right: pricing */}
                  {showCostData && (
                    <div className="flex shrink-0 flex-col items-end gap-1 text-right">
                      {v.computedPrice != null && (
                        <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                          {formatCurrency(v.computedPrice)}
                        </p>
                      )}
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        {v.pricingMode === "MARKUP" && <TrendingUp className="h-3 w-3" />}
                        {v.pricingMode === "MARGIN" && <TrendingUp className="h-3 w-3" />}
                        {v.pricingMode === "MANUAL" && <Tag className="h-3 w-3" />}
                        {pricingLabel(v)}
                      </div>
                      {v.recipeCost != null && (
                        <p className="text-xs text-muted-foreground">
                          Cost: {formatCurrency(v.recipeCost)}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* ── Tags ─────────────────────────────────────────────────────── */}
      {product.tags.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Tags</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {product.tags.map((tag) => (
              <Badge key={tag} variant="secondary">
                {tag}
              </Badge>
            ))}
          </CardContent>
        </Card>
      )}

      {/* ── Meta ─────────────────────────────────────────────────────── */}
      <Card>
        <CardContent className="py-3">
          <div className="flex flex-col gap-1 text-xs text-muted-foreground sm:flex-row sm:gap-6">
            <span>Created {formatDate(new Date(product.createdAt))}</span>
            <Separator orientation="vertical" className="hidden h-4 sm:block" />
            <span>Updated {formatDate(new Date(product.updatedAt))}</span>
            {product.category && (
              <>
                <Separator orientation="vertical" className="hidden h-4 sm:block" />
                <span>Category: {product.category}</span>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
