import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ChevronLeft } from "lucide-react"

import { requireAdmin } from "@/lib/auth/session"
import { getProduct, getActiveRecipes } from "@/features/products/queries/product.queries"
import { ProductForm } from "@/features/products/components/ProductForm"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const product = await getProduct(id)
  return { title: product ? `Edit: ${product.name}` : "Edit Product" }
}

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function EditProductPage({ params }: PageProps) {
  const { id } = await params
  await requireAdmin()

  const [product, recipeOptions] = await Promise.all([getProduct(id), getActiveRecipes()])

  if (!product || product.isArchived) notFound()

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          href={`/products/${id}`}
          className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          {product.name}
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">Edit product</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Changes to variants replace all existing variants. Pricing is recomputed from current
          recipe costs.
        </p>
      </div>

      <ProductForm mode="edit" product={product} recipeOptions={recipeOptions} />
    </div>
  )
}
