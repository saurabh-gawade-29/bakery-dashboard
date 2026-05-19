"use server"

import { revalidatePath } from "next/cache"
import { expenseRepository } from "@/server/repositories/expense.repository"
import { assertAuth, assertPermission } from "@/lib/auth/session"
import { getErrorMessage } from "@/lib/utils/errors"
import {
  CreateExpenseSchema,
  UpdateExpenseSchema,
  type CreateExpenseInput,
  type UpdateExpenseInput,
} from "@/features/expenses/schemas/expense.schema"
import type { ActionResult } from "@/types/api.types"
import type { ExpenseCategory } from "@prisma/client"

// ─────────────────────────────────────────────────────────────────
// Create
// ─────────────────────────────────────────────────────────────────

export async function createExpenseAction(
  input: CreateExpenseInput
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "create", "expenses")

    const parsed = CreateExpenseSchema.safeParse(input)
    if (!parsed.success) {
      return {
        success: false,
        error: "Validation failed",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
      }
    }

    const data = parsed.data
    const expense = await expenseRepository.create(
      {
        title: data.title,
        description: data.description || null,
        category: data.category as ExpenseCategory,
        amount: data.amount,
        expenseDate: data.expenseDate,
        supplierId: data.supplierId || null,
        receiptUrl: data.receiptUrl || null,
        isRecurring: data.isRecurring,
      },
      user.id
    )

    revalidatePath("/expenses")
    revalidatePath("/analytics")
    return { success: true, data: { id: expense.id } }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

// ─────────────────────────────────────────────────────────────────
// Update
// ─────────────────────────────────────────────────────────────────

export async function updateExpenseAction(
  id: string,
  input: UpdateExpenseInput
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "update", "expenses")

    const parsed = UpdateExpenseSchema.safeParse(input)
    if (!parsed.success) {
      return {
        success: false,
        error: "Validation failed",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
      }
    }

    const data = parsed.data
    await expenseRepository.update(id, {
      title: data.title,
      description: data.description !== undefined ? data.description || null : undefined,
      category: data.category as ExpenseCategory | undefined,
      amount: data.amount,
      expenseDate: data.expenseDate,
      supplierId: data.supplierId !== undefined ? data.supplierId || null : undefined,
      receiptUrl: data.receiptUrl !== undefined ? data.receiptUrl || null : undefined,
      isRecurring: data.isRecurring,
    })

    revalidatePath("/expenses")
    revalidatePath(`/expenses/${id}`)
    revalidatePath("/analytics")
    return { success: true, data: { id } }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

// ─────────────────────────────────────────────────────────────────
// Delete
// ─────────────────────────────────────────────────────────────────

export async function deleteExpenseAction(id: string): Promise<ActionResult> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "delete", "expenses")

    await expenseRepository.delete(id)

    revalidatePath("/expenses")
    revalidatePath("/analytics")
    return { success: true, data: undefined }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}
