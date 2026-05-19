/**
 * order.calculations.ts — Pure functions for order total computation.
 * No DB access. Safe for server and client use.
 */

import type { DiscountType } from "@prisma/client"

export type OrderItemInput = {
  quantity: number
  unitPrice: number // final unit price (snapshot or override)
}

export type OrderTotals = {
  subtotal: number
  deliveryFee: number
  discountAmount: number
  taxAmount: number
  totalAmount: number
  balanceDue: number
}

export type ComputeTotalsInput = {
  items: OrderItemInput[]
  deliveryFee?: number
  discountType?: DiscountType | null
  discountValue?: number | null
  taxRate?: number | null
  depositAmount?: number
  depositPaid?: boolean
}

export function computeOrderTotals(input: ComputeTotalsInput): OrderTotals {
  const {
    items,
    deliveryFee = 0,
    discountType,
    discountValue,
    taxRate,
    depositAmount = 0,
    depositPaid = false,
  } = input

  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0)

  let discountAmount = 0
  if (discountType && discountValue && discountValue > 0) {
    if (discountType === "FIXED") {
      discountAmount = Math.min(discountValue, subtotal)
    } else {
      // PERCENTAGE
      discountAmount = subtotal * (discountValue / 100)
    }
  }

  const afterDiscount = subtotal - discountAmount + deliveryFee
  const taxAmount = taxRate && taxRate > 0 ? afterDiscount * (taxRate / 100) : 0
  const totalAmount = afterDiscount + taxAmount

  const paidDeposit = depositPaid ? depositAmount : 0
  const balanceDue = Math.max(0, totalAmount - paidDeposit)

  return {
    subtotal: round2(subtotal),
    deliveryFee: round2(deliveryFee),
    discountAmount: round2(discountAmount),
    taxAmount: round2(taxAmount),
    totalAmount: round2(totalAmount),
    balanceDue: round2(balanceDue),
  }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100
}
