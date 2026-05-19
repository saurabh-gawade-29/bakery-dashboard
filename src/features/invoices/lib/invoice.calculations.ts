/**
 * invoice.calculations.ts — Pure functions for invoice maths.
 * No DB access. Safe to use on both server and client.
 */

export type InvoiceLineItem = {
  description: string
  quantity: number
  unitPrice: number
}

export function computeLineTotal(item: InvoiceLineItem): number {
  return Math.round(item.quantity * item.unitPrice * 100) / 100
}

export type InvoiceTotalsInput = {
  items: InvoiceLineItem[]
  deliveryFee: number
  discountType: "FIXED" | "PERCENTAGE" | null
  discountValue: number
  taxRate: number
  amountPaid: number
}

export type InvoiceTotals = {
  subtotal: number
  deliveryFee: number
  discountAmount: number
  afterDiscount: number
  taxAmount: number
  totalAmount: number
  amountPaid: number
  balanceDue: number
}

export function computeInvoiceTotals(opts: InvoiceTotalsInput): InvoiceTotals {
  const subtotal = opts.items.reduce((sum, i) => sum + computeLineTotal(i), 0)

  let discountAmount = 0
  if (opts.discountType === "FIXED") {
    discountAmount = Math.min(opts.discountValue, subtotal + opts.deliveryFee)
  } else if (opts.discountType === "PERCENTAGE") {
    discountAmount = ((subtotal + opts.deliveryFee) * opts.discountValue) / 100
  }
  discountAmount = Math.round(discountAmount * 100) / 100

  const afterDiscount = subtotal + opts.deliveryFee - discountAmount
  const taxAmount = Math.round(((afterDiscount * opts.taxRate) / 100) * 100) / 100
  const totalAmount = Math.round((afterDiscount + taxAmount) * 100) / 100
  const balanceDue = Math.max(0, Math.round((totalAmount - opts.amountPaid) * 100) / 100)

  return {
    subtotal: Math.round(subtotal * 100) / 100,
    deliveryFee: opts.deliveryFee,
    discountAmount,
    afterDiscount: Math.round(afterDiscount * 100) / 100,
    taxAmount,
    totalAmount,
    amountPaid: opts.amountPaid,
    balanceDue,
  }
}

/** Derive invoice status after recording a payment. */
export function deriveInvoiceStatus(
  totalAmount: number,
  amountPaid: number
): "DRAFT" | "ISSUED" | "PARTIALLY_PAID" | "PAID" {
  if (amountPaid <= 0) return "ISSUED"
  if (amountPaid >= totalAmount) return "PAID"
  return "PARTIALLY_PAID"
}
