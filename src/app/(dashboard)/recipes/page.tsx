import type { Metadata } from "next"
import Link from "next/link"
import { Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/shared/PageHeader"
import { requireAuth } from "@/lib/auth/session"
import { getRecipes, getRecipeCategories } from "@/features/recipes/queries/recipe.queries"
import { RecipeTable } from "@/features/recipes/components/RecipeTable"

export const metadata: Metadata = { title: "Recipes" }

export default async function RecipesPage() {
  const user = await requireAuth()
  const isAdmin = user.role === "ADMIN"

  const [recipes, categories] = await Promise.all([
    getRecipes({ includeArchived: true }),
    getRecipeCategories(),
  ])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recipes"
        description="Manage your cake and product recipes with full cost breakdowns."
        action={
          isAdmin ? (
            <Button asChild>
              <Link href="/recipes/new">
                <Plus className="mr-2 h-4 w-4" />
                New recipe
              </Link>
            </Button>
          ) : undefined
        }
      />

      <RecipeTable recipes={recipes} categories={categories} isAdmin={isAdmin} />
    </div>
  )
}
