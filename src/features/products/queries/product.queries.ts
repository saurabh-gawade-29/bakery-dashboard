/**
 * product.queries.ts — Server-side data fetching for the product module
 *
 * All functions run inside React Server Components. NOT server actions.
 */

import { productRepository } from "@/server/repositories/product.repository"
import type {
  ProductSummary,
  ProductDetail,
  RecipeOption,
} from "@/server/repositories/product.repository"

export type { ProductSummary, ProductDetail, RecipeOption }

export async function getProducts(opts?: { includeArchived?: boolean }): Promise<ProductSummary[]> {
  return productRepository.findMany(opts)
}

export async function getProduct(id: string): Promise<ProductDetail | null> {
  return productRepository.findById(id)
}

export async function getProductCategories(): Promise<string[]> {
  return productRepository.getCategories()
}

export async function getActiveRecipes(): Promise<RecipeOption[]> {
  return productRepository.getActiveRecipes()
}
