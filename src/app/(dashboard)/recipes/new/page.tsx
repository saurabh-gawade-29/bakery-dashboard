import type { Metadata } from "next"
import Link from "next/link"
import { ChevronLeft } from "lucide-react"

import { requireAdmin } from "@/lib/auth/session"
import {
  getRecipeIngredientOptions,
  getRecipeCostSettings,
} from "@/features/recipes/queries/recipe.queries"
import { RecipeForm } from "@/features/recipes/components/RecipeForm"

export const metadata: Metadata = { title: "New Recipe" }

export default async function NewRecipePage() {
  await requireAdmin()

  const [ingredientOptions, costSettings] = await Promise.all([
    getRecipeIngredientOptions(),
    getRecipeCostSettings(),
  ])

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          href="/recipes"
          className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          Recipes
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">New recipe</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Add ingredients, set costs, and calculate your recommended selling price.
        </p>
      </div>

      <RecipeForm mode="create" ingredientOptions={ingredientOptions} costSettings={costSettings} />
    </div>
  )
}
