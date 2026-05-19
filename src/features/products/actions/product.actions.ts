"use server"

/**
 * product.actions.ts — Server actions for the Product / Cake Catalog module
 *
 * Permissions:
 *  - create / update / archive: ADMIN only
 *  - read products: ADMIN + STAFF
 */

import { revalidatePath } from "next/cache"
import { productRepository } from "@/server/repositories/product.repository"
import { assertAuth, assertPermission } from "@/lib/auth/session"
import { getErrorMessage } from "@/lib/utils/errors"
import {
  CreateProductSchema,
  UpdateProductSchema,
  type CreateProductInput,
  type UpdateProductInput,
} from "@/features/products/schemas/product.schema"
import type { ActionResult } from "@/types/api.types"
import type { PricingMode } from "@prisma/client"

// ─── Helpers ──────────────────────────────────────────────────────

function mapVariants(variants: CreateProductInput["variants"]) {
  return variants.map((v, i) => ({
    label: v.label,
    description: v.description || null,
    flavor: v.flavor || null,
    size: v.size || null,
    sku: v.sku || null,
    recipeId: v.recipeId || null,
    recipeMultiplier: v.recipeMultiplier ?? 1,
    pricingMode: v.pricingMode as PricingMode,
    markupPct: v.markupPct ?? null,
    targetMarginPct: v.targetMarginPct ?? null,
    manualPrice: v.manualPrice ?? null,
    isActive: v.isActive ?? true,
    sortOrder: v.sortOrder ?? i,
  }))
}

// ─── Create ───────────────────────────────────────────────────────

export async function createProductAction(
  input: CreateProductInput
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "create", "products")

    const parsed = CreateProductSchema.safeParse(input)
    if (!parsed.success) {
      return {
        success: false,
        error: "Validation failed",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
      }
    }

    const { variants, ...productData } = parsed.data

    const nameTaken = await productRepository.isNameTaken(productData.name)
    if (nameTaken) {
      return {
        success: false,
        error: "A product with this name already exists",
        fieldErrors: { name: ["Name is already taken"] },
      }
    }

    const product = await productRepository.create(
      {
        name: productData.name,
        description: productData.description || null,
        category: productData.category || null,
        imageUrl: productData.imageUrl || null,
        tags: productData.tags ?? [],
        isActive: productData.isActive ?? true,
      },
      mapVariants(variants)
    )

    revalidatePath("/products")
    return { success: true, data: { id: product.id } }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

// ─── Update ───────────────────────────────────────────────────────

export async function updateProductAction(
  id: string,
  input: UpdateProductInput
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "update", "products")

    const parsed = UpdateProductSchema.safeParse(input)
    if (!parsed.success) {
      return {
        success: false,
        error: "Validation failed",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
      }
    }

    const { variants, ...productData } = parsed.data

    if (productData.name) {
      const nameTaken = await productRepository.isNameTaken(productData.name, id)
      if (nameTaken) {
        return {
          success: false,
          error: "A product with this name already exists",
          fieldErrors: { name: ["Name is already taken"] },
        }
      }
    }

    await productRepository.update(
      id,
      {
        name: productData.name,
        description:
          productData.description !== undefined ? productData.description || null : undefined,
        category: productData.category !== undefined ? productData.category || null : undefined,
        imageUrl: productData.imageUrl !== undefined ? productData.imageUrl || null : undefined,
        tags: productData.tags,
        isActive: productData.isActive,
      },
      mapVariants(variants)
    )

    revalidatePath("/products")
    revalidatePath(`/products/${id}`)
    return { success: true, data: { id } }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

// ─── Archive / Restore ────────────────────────────────────────────

export async function archiveProductAction(id: string): Promise<ActionResult> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "delete", "products")

    const inUse = await productRepository.hasOrderItems(id)
    if (inUse) {
      return {
        success: false,
        error:
          "This product has associated order items. Archive it only after those orders are completed.",
      }
    }

    await productRepository.softDelete(id)
    revalidatePath("/products")
    revalidatePath(`/products/${id}`)
    return { success: true, data: undefined }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

export async function restoreProductAction(id: string): Promise<ActionResult> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "update", "products")

    await productRepository.restore(id)
    revalidatePath("/products")
    revalidatePath(`/products/${id}`)
    return { success: true, data: undefined }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}
