import { z } from "zod"

export const ORDER_STATUSES = [
  "INQUIRY",
  "QUOTED",
  "CONFIRMED",
  "IN_PROGRESS",
  "READY",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "COMPLETED",
  "CANCELLED",
] as const

export type OrderStatusValue = (typeof ORDER_STATUSES)[number]

// ─── Helpers ────────────────────────────────────────────────────────────────

const emptyToUndefined = z.preprocess(
  (v) => (v === "" || v === null ? undefined : v),
  z.number().nonnegative().optional()
)

const emptyStringToNull = z.preprocess(
  (v) => (v === "" ? null : v),
  z.string().nullable().optional()
)

// ─── OrderItem schema ────────────────────────────────────────────────────────

export const OrderItemSchema = z.object({
  // Either linked to a product variant or custom
  productVariantId: z.string().nullable().optional(),

  // Snapshots — required even for custom items
  productNameSnapshot: z.string().min(1, "Item name is required"),
  variantLabelSnapshot: z.string().nullable().optional(),

  quantity: z.number().int().min(1, "Quantity must be at least 1"),

  // Price — must be provided (snapshot set on create, override allowed on update)
  unitPrice: z.number().nonnegative("Price must be 0 or greater"),
  unitPriceOverride: emptyToUndefined,

  // Cake extras
  cakeMessage: emptyStringToNull,
  customDescription: emptyStringToNull,
  notes: emptyStringToNull,
  isAddon: z.boolean().default(false),
})

export type OrderItemFormValues = z.infer<typeof OrderItemSchema>

// ─── CreateOrder schema ──────────────────────────────────────────────────────

export const CreateOrderSchema = z.object({
  customerId: z.string().min(1, "Customer is required"),

  status: z.enum(ORDER_STATUSES).default("INQUIRY"),

  eventDate: emptyStringToNull,
  dueDate: emptyStringToNull,

  staffId: z.string().nullable().optional(),

  depositAmount: z.number().nonnegative().default(0),
  depositPaid: z.boolean().default(false),

  discountType: z.enum(["FIXED", "PERCENTAGE"]).nullable().optional(),
  discountValue: emptyToUndefined,

  deliveryFee: emptyToUndefined,
  taxRate: emptyToUndefined,

  customerNotes: emptyStringToNull,
  internalNotes: emptyStringToNull,

  items: z.array(OrderItemSchema).min(1, "At least one item is required"),
})

export type CreateOrderFormValues = z.infer<typeof CreateOrderSchema>

// ─── UpdateOrder schema ──────────────────────────────────────────────────────

export const UpdateOrderSchema = CreateOrderSchema.partial().extend({
  items: z.array(OrderItemSchema).min(1, "At least one item is required"),
})

export type UpdateOrderFormValues = z.infer<typeof UpdateOrderSchema>

// ─── UpdateStatus schema ─────────────────────────────────────────────────────

export const UpdateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  note: z.string().nullable().optional(),
})

export type UpdateOrderStatusFormValues = z.infer<typeof UpdateOrderStatusSchema>
