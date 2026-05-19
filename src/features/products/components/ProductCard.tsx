import Link from "next/link"
import Image from "next/image"
import { Package } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { formatCurrency } from "@/lib/utils/currency"
import type { ProductSummary } from "@/server/repositories/product.repository"

interface ProductCardProps {
  product: ProductSummary
  isAdmin: boolean
}

export function ProductCard({ product, isAdmin: _isAdmin }: ProductCardProps) {
  const priceLabel = product.priceRange
    ? product.priceRange.min === product.priceRange.max
      ? formatCurrency(product.priceRange.min)
      : `${formatCurrency(product.priceRange.min)} – ${formatCurrency(product.priceRange.max)}`
    : null

  return (
    <Link href={`/products/${product.id}`} className="group block">
      <Card className="h-full overflow-hidden transition-shadow hover:shadow-md">
        {/* ── Image ─────────────────────────────────────────── */}
        <div className="relative aspect-square w-full overflow-hidden bg-muted">
          {product.imageUrl ? (
            <Image
              src={product.imageUrl}
              alt={product.name}
              fill
              className="object-cover transition-transform group-hover:scale-105"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <Package className="h-12 w-12 text-muted-foreground/30" />
            </div>
          )}

          {/* Status overlays */}
          {!product.isActive && !product.isArchived && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/60 backdrop-blur-[2px]">
              <Badge variant="secondary">Inactive</Badge>
            </div>
          )}
          {product.isArchived && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/60 backdrop-blur-[2px]">
              <Badge variant="outline" className="text-muted-foreground">
                Archived
              </Badge>
            </div>
          )}
        </div>

        {/* ── Content ───────────────────────────────────────── */}
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-2 font-medium leading-tight group-hover:underline">
              {product.name}
            </h3>
          </div>

          {product.category && (
            <p className="mt-1 text-xs text-muted-foreground">{product.category}</p>
          )}
        </CardContent>

        {/* ── Footer ────────────────────────────────────────── */}
        <CardFooter className="flex items-center justify-between px-4 pb-4 pt-0">
          <span className="text-sm text-muted-foreground">
            {product.activeVariantCount} {product.activeVariantCount === 1 ? "variant" : "variants"}
          </span>
          {priceLabel && <span className="text-sm font-semibold">{priceLabel}</span>}
        </CardFooter>
      </Card>
    </Link>
  )
}
