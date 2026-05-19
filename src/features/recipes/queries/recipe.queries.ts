/**
 * recipe.queries.ts — Server-side data fetching for the recipe module
 *
 * All functions run inside React Server Components. NOT server actions.
 */

import { db } from "@/server/db"
import { recipeRepository } from "@/server/repositories/recipe.repository"
import type {
  RecipeSummary,
  RecipeDetail,
  IngredientOption,
} from "@/server/repositories/recipe.repository"

export type { RecipeSummary, RecipeDetail, IngredientOption }

export async function getRecipes(opts?: { includeArchived?: boolean }): Promise<RecipeSummary[]> {
  return recipeRepository.findMany(opts)
}

export async function getRecipe(id: string): Promise<RecipeDetail | null> {
  return recipeRepository.findById(id)
}

export async function getRecipeCategories(): Promise<string[]> {
  return recipeRepository.getCategories()
}

export async function getRecipeIngredientOptions(): Promise<IngredientOption[]> {
  return recipeRepository.getIngredientOptions()
}

/**
 * Fetch the business settings singleton for labor rate.
 * Returns serialized numbers — safe to pass to client components.
 */
export async function getRecipeCostSettings(): Promise<{
  hourlyLaborRate: number
  monthlyOverheadCost: number
  estimatedMonthlyUnits: number
}> {
  const settings = await db.businessSettings.findUnique({
    where: { id: "singleton" },
    select: {
      hourlyLaborRate: true,
      monthlyOverheadCost: true,
      estimatedMonthlyUnits: true,
    },
  })

  return {
    hourlyLaborRate: Number(settings?.hourlyLaborRate ?? 0),
    monthlyOverheadCost: Number(settings?.monthlyOverheadCost ?? 0),
    estimatedMonthlyUnits: settings?.estimatedMonthlyUnits ?? 1,
  }
}
