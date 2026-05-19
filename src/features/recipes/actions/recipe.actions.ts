"use server"

/**
 * recipe.actions.ts — Server actions for the recipe costing module
 *
 * Permissions:
 *  - create recipe: ADMIN only
 *  - update recipe: ADMIN only
 *  - archive/restore: ADMIN only
 *  - read recipes: ADMIN + STAFF (read-only for STAFF)
 */

import { revalidatePath } from "next/cache"
import { recipeRepository } from "@/server/repositories/recipe.repository"
import { assertAuth, assertPermission } from "@/lib/auth/session"
import { getErrorMessage } from "@/lib/utils/errors"
import {
  CreateRecipeSchema,
  UpdateRecipeSchema,
  type CreateRecipeInput,
  type UpdateRecipeInput,
} from "@/features/recipes/schemas/recipe.schema"
import type { ActionResult } from "@/types/api.types"
import type { MeasurementUnit } from "@prisma/client"

// ─────────────────────────────────────────────────────────────────
// Create
// ─────────────────────────────────────────────────────────────────

export async function createRecipeAction(
  input: CreateRecipeInput
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "create", "recipes")

    const parsed = CreateRecipeSchema.safeParse(input)
    if (!parsed.success) {
      return {
        success: false,
        error: "Validation failed",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
      }
    }

    const { ingredients, ...recipeData } = parsed.data

    const nameTaken = await recipeRepository.isNameTaken(recipeData.name)
    if (nameTaken) {
      return {
        success: false,
        error: "A recipe with this name already exists",
        fieldErrors: { name: ["Name is already taken"] },
      }
    }

    const recipe = await recipeRepository.create(
      {
        name: recipeData.name,
        description: recipeData.description || null,
        category: recipeData.category || null,
        notes: recipeData.notes || null,
        cakeType: recipeData.cakeType || null,
        flavor: recipeData.flavor || null,
        size: recipeData.size || null,
        shape: recipeData.shape || null,
        layers: recipeData.layers ?? null,
        servings: recipeData.servings ?? null,
        decorationType: recipeData.decorationType || null,
        yieldQuantity: recipeData.yieldQuantity,
        yieldUnit: recipeData.yieldUnit,
        estimatedLaborMinutes: recipeData.estimatedLaborMinutes,
        decorationCost: recipeData.decorationCost ?? null,
        packagingCost: recipeData.packagingCost ?? null,
        utilitiesCost: recipeData.utilitiesCost ?? null,
        overheadCost: recipeData.overheadCost ?? null,
        targetMarginPct: recipeData.targetMarginPct ?? null,
        targetMarkupPct: recipeData.targetMarkupPct ?? null,
      },
      ingredients.map((ri) => ({
        ingredientId: ri.ingredientId,
        quantity: ri.quantity,
        unit: ri.unit as MeasurementUnit,
        notes: ri.notes || null,
      }))
    )

    revalidatePath("/recipes")
    return { success: true, data: { id: recipe.id } }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

// ─────────────────────────────────────────────────────────────────
// Update
// ─────────────────────────────────────────────────────────────────

export async function updateRecipeAction(
  id: string,
  input: UpdateRecipeInput
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "update", "recipes")

    const parsed = UpdateRecipeSchema.safeParse(input)
    if (!parsed.success) {
      return {
        success: false,
        error: "Validation failed",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
      }
    }

    const { ingredients, ...recipeData } = parsed.data

    if (recipeData.name) {
      const nameTaken = await recipeRepository.isNameTaken(recipeData.name, id)
      if (nameTaken) {
        return {
          success: false,
          error: "A recipe with this name already exists",
          fieldErrors: { name: ["Name is already taken"] },
        }
      }
    }

    await recipeRepository.update(
      id,
      {
        name: recipeData.name,
        description:
          recipeData.description !== undefined ? recipeData.description || null : undefined,
        category: recipeData.category !== undefined ? recipeData.category || null : undefined,
        notes: recipeData.notes !== undefined ? recipeData.notes || null : undefined,
        cakeType: recipeData.cakeType !== undefined ? recipeData.cakeType || null : undefined,
        flavor: recipeData.flavor !== undefined ? recipeData.flavor || null : undefined,
        size: recipeData.size !== undefined ? recipeData.size || null : undefined,
        shape: recipeData.shape !== undefined ? recipeData.shape || null : undefined,
        layers: recipeData.layers !== undefined ? (recipeData.layers ?? null) : undefined,
        servings: recipeData.servings !== undefined ? (recipeData.servings ?? null) : undefined,
        decorationType:
          recipeData.decorationType !== undefined ? recipeData.decorationType || null : undefined,
        yieldQuantity: recipeData.yieldQuantity,
        yieldUnit: recipeData.yieldUnit,
        estimatedLaborMinutes: recipeData.estimatedLaborMinutes,
        decorationCost:
          recipeData.decorationCost !== undefined ? (recipeData.decorationCost ?? null) : undefined,
        packagingCost:
          recipeData.packagingCost !== undefined ? (recipeData.packagingCost ?? null) : undefined,
        utilitiesCost:
          recipeData.utilitiesCost !== undefined ? (recipeData.utilitiesCost ?? null) : undefined,
        overheadCost:
          recipeData.overheadCost !== undefined ? (recipeData.overheadCost ?? null) : undefined,
        targetMarginPct:
          recipeData.targetMarginPct !== undefined
            ? (recipeData.targetMarginPct ?? null)
            : undefined,
        targetMarkupPct:
          recipeData.targetMarkupPct !== undefined
            ? (recipeData.targetMarkupPct ?? null)
            : undefined,
      },
      ingredients.map((ri) => ({
        ingredientId: ri.ingredientId,
        quantity: ri.quantity,
        unit: ri.unit as MeasurementUnit,
        notes: ri.notes || null,
      }))
    )

    revalidatePath("/recipes")
    revalidatePath(`/recipes/${id}`)
    return { success: true, data: { id } }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

// ─────────────────────────────────────────────────────────────────
// Archive / Restore
// ─────────────────────────────────────────────────────────────────

export async function archiveRecipeAction(id: string): Promise<ActionResult> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "delete", "recipes")

    const inUse = await recipeRepository.isUsedInProductVariants(id)
    if (inUse) {
      return {
        success: false,
        error:
          "This recipe is linked to one or more product variants. Unlink it from all products before archiving.",
      }
    }

    await recipeRepository.softDelete(id)
    revalidatePath("/recipes")
    revalidatePath(`/recipes/${id}`)
    return { success: true, data: undefined }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

export async function restoreRecipeAction(id: string): Promise<ActionResult> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "update", "recipes")

    await recipeRepository.restore(id)
    revalidatePath("/recipes")
    revalidatePath(`/recipes/${id}`)
    return { success: true, data: undefined }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}
