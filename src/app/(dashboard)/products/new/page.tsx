import type { Metadata } from "next"
import Link from "next/link"
import { ChevronLeft } from "lucide-react"

import { requireAdmin } from "@/lib/auth/session"
import { getActiveRecipes } from "@/features/products/queries/product.queries"
import { ProductForm } from "@/features/products/components/ProductForm"

export const metadata: Metadata = { title: "New Product" }

export default async function NewProductPage() {
  await requireAdmin()
  const recipeOptions = await getActiveRecipes()

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          href="/products"
          className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          Products
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">New product</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Create a product with one or more variants. Link recipes for automatic cost-based pricing.
        </p>
      </div>

      <ProductForm mode="create" recipeOptions={recipeOptions} />
    </div>
  )
}
