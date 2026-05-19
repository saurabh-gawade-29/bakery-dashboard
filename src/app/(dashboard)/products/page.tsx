import type { Metadata } from "next"
import Link from "next/link"
import { Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/shared/PageHeader"
import { requireAuth } from "@/lib/auth/session"
import { getProducts, getProductCategories } from "@/features/products/queries/product.queries"
import { ProductTable } from "@/features/products/components/ProductTable"

export const metadata: Metadata = { title: "Products" }

export default async function ProductsPage() {
  const user = await requireAuth()
  const isAdmin = user.role === "ADMIN"

  const [products, categories] = await Promise.all([
    getProducts({ includeArchived: true }),
    getProductCategories(),
  ])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products"
        description="Manage your cake and product catalog. Link recipes to variants for automatic cost-based pricing."
        action={
          isAdmin ? (
            <Button asChild>
              <Link href="/products/new">
                <Plus className="mr-2 h-4 w-4" />
                New product
              </Link>
            </Button>
          ) : undefined
        }
      />

      <ProductTable products={products} categories={categories} isAdmin={isAdmin} />
    </div>
  )
}
