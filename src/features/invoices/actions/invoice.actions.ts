"use server"

import { revalidatePath } from "next/cache"
import { assertAuth, assertPermission } from "@/lib/auth/session"
import { getErrorMessage } from "@/lib/utils/errors"
import { invoiceRepository } from "@/server/repositories/invoice.repository"
import { getOrder } from "@/features/orders/queries/order.queries"
import {
  CreateInvoiceSchema,
  UpdateInvoiceSchema,
  UpdateInvoiceStatusSchema,
  RecordPaymentSchema,
} from "@/features/invoices/schemas/invoice.schema"
import { computeInvoiceTotals } from "@/features/invoices/lib/invoice.calculations"
import type { ActionResult } from "@/types/api.types"
import type { InvoiceStatus, PaymentMethod } from "@prisma/client"

// ─── Create invoice from order ────────────────────────────────────

export async function createInvoiceAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "create", "invoices")

    const parsed = CreateInvoiceSchema.safeParse(input)
    if (!parsed.success) {
      return {
        success: false,
        error: "Validation failed",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
      }
    }
    const d = parsed.data

    // Fetch the order to auto-populate invoice items
    const order = await getOrder(d.orderId)
    if (!order) return { success: false, error: "Order not found" }

    // Check no invoice already exists for this order
    const existing = await invoiceRepository.findByOrderId(d.orderId)
    if (existing) return { success: false, error: "An invoice already exists for this order" }

    // Build invoice items from order items
    const items = order.items.map((item, i) => {
      const description = [
        item.productNameSnapshot ?? item.recipeNameSnapshot ?? item.customDescription ?? "Item",
        item.variantLabelSnapshot ? `(${item.variantLabelSnapshot})` : null,
        item.cakeMessage ? `— Message: "${item.cakeMessage}"` : null,
      ]
        .filter(Boolean)
        .join(" ")

      return {
        description,
        quantity: item.quantity,
        unitPrice: item.effectiveUnitPrice,
        lineTotal: item.lineTotal,
        sortOrder: i,
      }
    })

    const deliveryFee = d.deliveryFee ?? order.deliveryFee ?? 0
    const discountType = d.discountType ?? order.discountType ?? null
    const discountValue = d.discountValue ?? order.discountValue ?? 0
    const taxRate = d.taxRate ?? order.taxRate ?? 0
    const taxLabel = d.taxLabel ?? "VAT"

    const totals = computeInvoiceTotals({
      items,
      deliveryFee,
      discountType: discountType as "FIXED" | "PERCENTAGE" | null,
      discountValue,
      taxRate,
      amountPaid: 0,
    })

    const invoice = await invoiceRepository.create({
      orderId: d.orderId,
      createdById: user.id,
      dueDate: d.dueDate ?? null,
      notes: d.notes ?? null,
      deliveryFee: totals.deliveryFee,
      discountType: discountType as "FIXED" | "PERCENTAGE" | null,
      discountValue,
      discountAmount: totals.discountAmount,
      taxLabel,
      taxRate,
      taxAmount: totals.taxAmount,
      subtotal: totals.subtotal,
      totalAmount: totals.totalAmount,
      items,
    })

    revalidatePath("/invoices")
    revalidatePath(`/orders/${d.orderId}`)
    return { success: true, data: { id: invoice.id } }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

// ─── Update invoice (notes / due date) ───────────────────────────

export async function updateInvoiceAction(
  id: string,
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "update", "invoices")

    const parsed = UpdateInvoiceSchema.safeParse(input)
    if (!parsed.success) return { success: false, error: "Validation failed" }

    await invoiceRepository.update(id, parsed.data)
    revalidatePath(`/invoices/${id}`)
    return { success: true, data: { id } }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

// ─── Update invoice status ────────────────────────────────────────

export async function updateInvoiceStatusAction(id: string, input: unknown): Promise<ActionResult> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "update", "invoices")

    const parsed = UpdateInvoiceStatusSchema.safeParse(input)
    if (!parsed.success) return { success: false, error: "Invalid status" }

    await invoiceRepository.updateStatus(id, parsed.data.status as InvoiceStatus)
    revalidatePath(`/invoices/${id}`)
    revalidatePath("/invoices")
    return { success: true }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

// ─── Void invoice ─────────────────────────────────────────────────

export async function voidInvoiceAction(id: string): Promise<ActionResult> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "void", "invoices")

    await invoiceRepository.updateStatus(id, "VOID")
    revalidatePath(`/invoices/${id}`)
    revalidatePath("/invoices")
    return { success: true }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

// ─── Record payment ───────────────────────────────────────────────

export async function recordPaymentAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "create", "payments")

    const parsed = RecordPaymentSchema.safeParse(input)
    if (!parsed.success) {
      return {
        success: false,
        error: "Validation failed",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
      }
    }
    const d = parsed.data

    const inv = await invoiceRepository.recordPayment({
      invoiceId: d.invoiceId,
      amount: d.amount,
      method: d.method as PaymentMethod,
      reference: d.reference ?? null,
      paidAt: d.paidAt ?? null,
      notes: d.notes ?? null,
      recordedById: user.id,
    })

    revalidatePath(`/invoices/${d.invoiceId}`)
    revalidatePath("/invoices")
    return { success: true, data: { id: inv.id } }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

// ─── Delete payment ───────────────────────────────────────────────

export async function deletePaymentAction(
  paymentId: string,
  invoiceId: string
): Promise<ActionResult> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "delete", "payments")

    await invoiceRepository.deletePayment(paymentId)
    revalidatePath(`/invoices/${invoiceId}`)
    revalidatePath("/invoices")
    return { success: true }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}
