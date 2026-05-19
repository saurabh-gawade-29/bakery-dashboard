import { z } from "zod"

export const INVOICE_STATUSES = [
  "DRAFT",
  "ISSUED",
  "PARTIALLY_PAID",
  "PAID",
  "VOID",
  "OVERDUE",
] as const
export type InvoiceStatusValue = (typeof INVOICE_STATUSES)[number]

export const PAYMENT_METHODS = ["CASH", "CARD", "BANK_TRANSFER", "CHEQUE", "OTHER"] as const

export const PAYMENT_METHOD_LABELS: Record<(typeof PAYMENT_METHODS)[number], string> = {
  CASH: "Cash",
  CARD: "Card",
  BANK_TRANSFER: "Bank transfer",
  CHEQUE: "Cheque",
  OTHER: "Other",
}

// ─── Invoice creation (from an existing order) ───────────────────

export const CreateInvoiceSchema = z.object({
  orderId: z.string().min(1, "Order is required"),
  dueDate: z.string().nullable().optional(),
  notes: z.string().max(2000).nullable().optional(),
  // Pricing can be overridden from order defaults
  deliveryFee: z.number().min(0).default(0),
  discountType: z.enum(["FIXED", "PERCENTAGE"]).nullable().optional(),
  discountValue: z.number().min(0).default(0),
  taxLabel: z.string().min(1).default("VAT"),
  taxRate: z.number().min(0).max(100).default(0),
})
export type CreateInvoiceValues = z.infer<typeof CreateInvoiceSchema>

// ─── Update notes / due date ────────────────────────────────────

export const UpdateInvoiceSchema = z.object({
  dueDate: z.string().nullable().optional(),
  notes: z.string().max(2000).nullable().optional(),
})
export type UpdateInvoiceValues = z.infer<typeof UpdateInvoiceSchema>

// ─── Status update ───────────────────────────────────────────────

export const UpdateInvoiceStatusSchema = z.object({
  status: z.enum(["DRAFT", "ISSUED", "PARTIALLY_PAID", "PAID", "VOID", "OVERDUE"]),
})

// ─── Record payment ──────────────────────────────────────────────

export const RecordPaymentSchema = z.object({
  invoiceId: z.string().min(1),
  amount: z.number().positive("Amount must be greater than zero"),
  method: z.enum(["CASH", "CARD", "BANK_TRANSFER", "CHEQUE", "OTHER"]),
  reference: z.string().max(100).nullable().optional(),
  paidAt: z.string().optional(),
  notes: z.string().max(500).nullable().optional(),
})
export type RecordPaymentValues = z.infer<typeof RecordPaymentSchema>
