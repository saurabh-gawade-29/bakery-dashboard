"use server"

/**
 * inventory.actions.ts — Server actions for the inventory feature
 *
 * Permissions:
 *  - create ingredient:  ADMIN only
 *  - update ingredient:  ADMIN only
 *  - delete ingredient:  ADMIN only
 *  - adjust stock:       ADMIN + STAFF (STAFF can "update" inventory)
 */

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { ingredientRepository } from "@/server/repositories/ingredient.repository"
import { assertAuth, assertPermission } from "@/lib/auth/session"
import { getErrorMessage } from "@/lib/utils/errors"
import {
  CreateIngredientSchema,
  UpdateIngredientSchema,
  StockAdjustSchema,
  type CreateIngredientInput,
  type UpdateIngredientInput,
  type StockAdjustInput,
} from "@/features/inventory/schemas/inventory.schema"
import type { ActionResult } from "@/types/api.types"
import type { MeasurementUnit } from "@prisma/client"

// ─────────────────────────────────────────────────────────────────
// Create
// ─────────────────────────────────────────────────────────────────

export async function createIngredientAction(
  input: CreateIngredientInput
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "create", "inventory")

    const parsed = CreateIngredientSchema.safeParse(input)
    if (!parsed.success) {
      return {
        success: false,
        error: "Validation failed",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
      }
    }

    const data = parsed.data

    // Check unique name
    const taken = await ingredientRepository.isNameTaken(data.name)
    if (taken) {
      return {
        success: false,
        error: "An ingredient with this name already exists",
        fieldErrors: { name: ["Name is already taken"] },
      }
    }

    const ingredient = await ingredientRepository.create(
      {
        name: data.name,
        description: data.description || null,
        category: data.category || null,
        unit: data.unit as MeasurementUnit,
        costPerUnit: data.costPerUnit,
        currentStock: data.currentStock ?? 0,
        lowStockThreshold: data.lowStockThreshold ?? 0,
        supplierId: data.supplierId || null,
        sku: data.sku || null,
      },
      user.id
    )

    revalidatePath("/inventory")
    return { success: true, data: { id: ingredient.id } }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

// ─────────────────────────────────────────────────────────────────
// Update
// ─────────────────────────────────────────────────────────────────

export async function updateIngredientAction(
  id: string,
  input: UpdateIngredientInput
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "update", "inventory")

    const parsed = UpdateIngredientSchema.safeParse(input)
    if (!parsed.success) {
      return {
        success: false,
        error: "Validation failed",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
      }
    }

    const data = parsed.data

    // Check name uniqueness (excluding this ingredient)
    if (data.name) {
      const taken = await ingredientRepository.isNameTaken(data.name, id)
      if (taken) {
        return {
          success: false,
          error: "An ingredient with this name already exists",
          fieldErrors: { name: ["Name is already taken"] },
        }
      }
    }

    await ingredientRepository.update(id, {
      name: data.name,
      description: data.description !== undefined ? data.description || null : undefined,
      category: data.category !== undefined ? data.category || null : undefined,
      unit: data.unit as MeasurementUnit | undefined,
      costPerUnit: data.costPerUnit,
      lowStockThreshold: data.lowStockThreshold,
      supplierId: data.supplierId !== undefined ? data.supplierId || null : undefined,
      sku: data.sku !== undefined ? data.sku || null : undefined,
    })

    revalidatePath("/inventory")
    revalidatePath(`/inventory/${id}`)
    return { success: true, data: { id } }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

// ─────────────────────────────────────────────────────────────────
// Archive / Restore
// ─────────────────────────────────────────────────────────────────

export async function archiveIngredientAction(id: string): Promise<ActionResult> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "delete", "inventory")

    const usedInRecipes = await ingredientRepository.isUsedInRecipes(id)
    if (usedInRecipes) {
      return {
        success: false,
        error:
          "This ingredient is used in one or more recipes. Remove it from all recipes before archiving.",
      }
    }

    await ingredientRepository.softDelete(id)
    revalidatePath("/inventory")
    revalidatePath(`/inventory/${id}`)
    return { success: true, data: undefined }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

export async function restoreIngredientAction(id: string): Promise<ActionResult> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "update", "inventory")

    await ingredientRepository.restore(id)
    revalidatePath("/inventory")
    revalidatePath(`/inventory/${id}`)
    return { success: true, data: undefined }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

// ─────────────────────────────────────────────────────────────────
// Stock adjustment
// ─────────────────────────────────────────────────────────────────

export async function adjustStockAction(
  ingredientId: string,
  input: StockAdjustInput
): Promise<ActionResult<{ stockBefore: number; stockAfter: number }>> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "update", "inventory")

    const parsed = StockAdjustSchema.safeParse(input)
    if (!parsed.success) {
      return {
        success: false,
        error: "Validation failed",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
      }
    }

    const data = parsed.data

    const result = await ingredientRepository.adjustStock(ingredientId, {
      type: data.type,
      quantity: data.quantity,
      direction: data.direction,
      note: data.note || null,
      reference: data.reference || null,
      costPerUnit: data.costPerUnit ?? null,
      performedById: user.id,
    })

    revalidatePath("/inventory")
    revalidatePath(`/inventory/${ingredientId}`)
    return { success: true, data: result }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

// ─────────────────────────────────────────────────────────────────
// Form redirect helpers (for use after create/update)
// ─────────────────────────────────────────────────────────────────

/**
 * Create ingredient and redirect to the detail page.
 * Call this from a server form action (not useServerAction).
 */
export async function createIngredientAndRedirect(input: CreateIngredientInput) {
  const result = await createIngredientAction(input)
  if (result.success) {
    redirect(`/inventory/${result.data.id}`)
  }
  return result
}
