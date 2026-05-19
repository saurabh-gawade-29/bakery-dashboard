/**
 * inventory.queries.ts — Server-side data fetching for the inventory feature
 *
 * Called from:
 *  - app/(dashboard)/inventory/* pages (React Server Components)
 *
 * These are NOT server actions — they don't use "use server".
 * They are plain async functions that run during RSC rendering.
 */

import { ingredientRepository } from "@/server/repositories/ingredient.repository"
import { db } from "@/server/db"

export type {
  IngredientSummary,
  IngredientDetail,
  IngredientTransactionRow,
} from "@/server/repositories/ingredient.repository"

// ─────────────────────────────────────────────────────────────────
// Ingredient queries
// ─────────────────────────────────────────────────────────────────

export async function getIngredients(
  params: {
    search?: string
    category?: string
    page?: number
    limit?: number
  } = {}
) {
  return ingredientRepository.findMany(params)
}

export async function getIngredient(id: string) {
  return ingredientRepository.findById(id)
}

export async function getLowStockIngredients() {
  return ingredientRepository.findLowStock()
}

export async function getIngredientCategories() {
  return ingredientRepository.getCategories()
}

export async function getIngredientTransactions(
  ingredientId: string,
  params: { page?: number; limit?: number } = {}
) {
  return ingredientRepository.findTransactions(ingredientId, params)
}

// ─────────────────────────────────────────────────────────────────
// Supplier query (for the ingredient form supplier dropdown)
// ─────────────────────────────────────────────────────────────────

export type SupplierOption = { id: string; name: string }

export async function getActiveSuppliers(): Promise<SupplierOption[]> {
  return db.supplier.findMany({
    where: { isActive: true },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  })
}
