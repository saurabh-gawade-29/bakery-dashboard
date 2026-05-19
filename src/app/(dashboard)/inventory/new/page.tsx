import type { Metadata } from "next"
import Link from "next/link"
import { ChevronLeft } from "lucide-react"

import { PageHeader } from "@/components/shared/PageHeader"
import { requireAdmin } from "@/lib/auth/session"
import { getActiveSuppliers } from "@/features/inventory/queries/inventory.queries"
import { IngredientForm } from "@/features/inventory/components/IngredientForm"

export const metadata: Metadata = { title: "Add Ingredient" }

export default async function NewIngredientPage() {
  // Only admins can create ingredients
  await requireAdmin()

  const suppliers = await getActiveSuppliers()

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          href="/inventory"
          className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          Back to inventory
        </Link>
        <PageHeader title="Add ingredient" description="Add a new ingredient to your inventory" />
      </div>

      <div className="rounded-xl border bg-card p-6 shadow-sm">
        <IngredientForm suppliers={suppliers} />
      </div>
    </div>
  )
}
