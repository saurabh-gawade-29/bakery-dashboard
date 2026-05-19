"use server"

/**
 * order.actions.ts — Server actions for the Order Management module.
 *
 * Permissions:
 *  - create / read / update orders: ADMIN + STAFF
 *  - delete / cancel orders:        ADMIN only
 */

import { revalidatePath } from "next/cache"
import { assertAuth, assertPermission } from "@/lib/auth/session"
import { getErrorMessage } from "@/lib/utils/errors"
import { orderRepository } from "@/server/repositories/order.repository"
import {
  CreateOrderSchema,
  UpdateOrderSchema,
  UpdateOrderStatusSchema,
} from "@/features/orders/schemas/order.schema"
import type { ActionResult } from "@/types/api.types"
import type { OrderStatus } from "@prisma/client"

// ─── Create ───────────────────────────────────────────────────────

export async function createOrderAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "create", "orders")

    const parsed = CreateOrderSchema.safeParse(input)
    if (!parsed.success) {
      return {
        success: false,
        error: "Validation failed",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
      }
    }

    const d = parsed.data

    const order = await orderRepository.create(
      {
        customerId: d.customerId,
        status: d.status as OrderStatus,
        eventDate: d.eventDate ?? null,
        dueDate: d.dueDate ?? null,
        staffId: d.staffId ?? null,
        depositAmount: d.depositAmount,
        depositPaid: d.depositPaid,
        discountType: d.discountType ?? null,
        discountValue: d.discountValue ?? null,
        deliveryFee: d.deliveryFee ?? null,
        taxRate: d.taxRate ?? null,
        customerNotes: d.customerNotes ?? null,
        internalNotes: d.internalNotes ?? null,
        items: d.items.map((item) => ({
          productVariantId: item.productVariantId ?? null,
          productNameSnapshot: item.productNameSnapshot,
          variantLabelSnapshot: item.variantLabelSnapshot ?? null,
          quantity: item.quantity,
          unitPriceSnapshot: item.unitPrice,
          unitPriceOverride: item.unitPriceOverride ?? null,
          cakeMessage: item.cakeMessage ?? null,
          isAddon: item.isAddon,
          customDescription: item.customDescription ?? null,
          notes: item.notes ?? null,
        })),
      },
      user.id
    )

    revalidatePath("/orders")
    return { success: true, data: { id: order.id } }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

// ─── Update ───────────────────────────────────────────────────────

export async function updateOrderAction(
  id: string,
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "update", "orders")

    const parsed = UpdateOrderSchema.safeParse(input)
    if (!parsed.success) {
      return {
        success: false,
        error: "Validation failed",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
      }
    }

    const d = parsed.data

    await orderRepository.update(
      id,
      {
        customerId: d.customerId,
        status: d.status as OrderStatus | undefined,
        eventDate: d.eventDate !== undefined ? (d.eventDate ?? null) : undefined,
        dueDate: d.dueDate !== undefined ? (d.dueDate ?? null) : undefined,
        staffId: d.staffId !== undefined ? d.staffId : undefined,
        depositAmount: d.depositAmount,
        depositPaid: d.depositPaid,
        discountType: d.discountType !== undefined ? d.discountType : undefined,
        discountValue: d.discountValue !== undefined ? d.discountValue : undefined,
        deliveryFee: d.deliveryFee !== undefined ? d.deliveryFee : undefined,
        taxRate: d.taxRate !== undefined ? d.taxRate : undefined,
        customerNotes: d.customerNotes !== undefined ? d.customerNotes : undefined,
        internalNotes: d.internalNotes !== undefined ? d.internalNotes : undefined,
        items: (d.items ?? []).map((item) => ({
          productVariantId: item.productVariantId ?? null,
          productNameSnapshot: item.productNameSnapshot,
          variantLabelSnapshot: item.variantLabelSnapshot ?? null,
          quantity: item.quantity,
          unitPriceSnapshot: item.unitPrice,
          unitPriceOverride: item.unitPriceOverride ?? null,
          cakeMessage: item.cakeMessage ?? null,
          isAddon: item.isAddon,
          customDescription: item.customDescription ?? null,
          notes: item.notes ?? null,
        })),
      },
      user.id
    )

    revalidatePath("/orders")
    revalidatePath(`/orders/${id}`)
    return { success: true, data: { id } }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

// ─── Update Status ────────────────────────────────────────────────

export async function updateOrderStatusAction(id: string, input: unknown): Promise<ActionResult> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "update", "orders")

    const parsed = UpdateOrderStatusSchema.safeParse(input)
    if (!parsed.success) {
      return {
        success: false,
        error: "Validation failed",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
      }
    }

    await orderRepository.updateStatus(
      id,
      parsed.data.status as OrderStatus,
      user.id,
      parsed.data.note
    )

    revalidatePath("/orders")
    revalidatePath(`/orders/${id}`)
    return { success: true, data: undefined }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

// ─── Cancel ───────────────────────────────────────────────────────

export async function cancelOrderAction(id: string, note?: string): Promise<ActionResult> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "delete", "orders")

    await orderRepository.updateStatus(id, "CANCELLED", user.id, note ?? "Order cancelled")

    revalidatePath("/orders")
    revalidatePath(`/orders/${id}`)
    return { success: true, data: undefined }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}
