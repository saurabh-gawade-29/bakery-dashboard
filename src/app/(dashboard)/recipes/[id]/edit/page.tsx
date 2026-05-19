import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ChevronLeft } from "lucide-react"

import { requireAdmin } from "@/lib/auth/session"
import {
  getRecipe,
  getRecipeIngredientOptions,
  getRecipeCostSettings,
} from "@/features/recipes/queries/recipe.queries"
import { RecipeForm } from "@/features/recipes/components/RecipeForm"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const recipe = await getRecipe(id)
  return { title: recipe ? `Edit: ${recipe.name}` : "Edit Recipe" }
}

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function EditRecipePage({ params }: PageProps) {
  const { id } = await params
  await requireAdmin()

  const [recipe, ingredientOptions, costSettings] = await Promise.all([
    getRecipe(id),
    getRecipeIngredientOptions(),
    getRecipeCostSettings(),
  ])

  if (!recipe || recipe.isArchived) notFound()

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          href={`/recipes/${id}`}
          className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          {recipe.name}
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">Edit recipe</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Changes are saved as a new version. Ingredient costs reflect current prices.
        </p>
      </div>

      <RecipeForm
        mode="edit"
        recipe={recipe}
        ingredientOptions={ingredientOptions}
        costSettings={costSettings}
      />
    </div>
  )
}
