import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ChevronLeft } from "lucide-react"

import { PageHeader } from "@/components/shared/PageHeader"
import { requireAdmin } from "@/lib/auth/session"
import { getIngredient, getActiveSuppliers } from "@/features/inventory/queries/inventory.queries"
import { IngredientForm } from "@/features/inventory/components/IngredientForm"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const ingredient = await getIngredient(id)
  return { title: ingredient ? `Edit ${ingredient.name}` : "Edit Ingredient" }
}

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function EditIngredientPage({ params }: PageProps) {
  const { id } = await params

  // Only admins can edit ingredients
  await requireAdmin()

  const [ingredient, suppliers] = await Promise.all([getIngredient(id), getActiveSuppliers()])

  if (!ingredient) notFound()
  if (!ingredient.isActive) {
    // Redirect archived ingredients back to the detail page
    notFound()
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          href={`/inventory/${id}`}
          className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          Back to {ingredient.name}
        </Link>
        <PageHeader title="Edit ingredient" description={`Updating ${ingredient.name}`} />
      </div>

      <div className="rounded-xl border bg-card p-6 shadow-sm">
        <IngredientForm ingredient={ingredient} suppliers={suppliers} />
      </div>
    </div>
  )
}
