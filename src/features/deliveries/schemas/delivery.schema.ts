import { z } from "zod"

export const DELIVERY_STATUSES = [
  "SCHEDULED",
  "PREPARING",
  "DISPATCHED",
  "DELIVERED",
  "FAILED",
] as const

export type DeliveryStatusValue = (typeof DELIVERY_STATUSES)[number]

// ─── Helpers ─────────────────────────────────────────────────────

const emptyToUndefined = z.preprocess(
  (v) => (v === "" || v === null ? undefined : v),
  z.number().nonnegative().optional()
)

const emptyStringToNull = z.preprocess(
  (v) => (v === "" ? null : v),
  z.string().nullable().optional()
)

// ─── Create / Update delivery ─────────────────────────────────────

export const DeliveryFormSchema = z
  .object({
    orderId: z.string().min(1, "Order is required"),
    type: z.enum(["PICKUP", "DELIVERY"]),
    pricingMode: z.enum(["FLAT", "ZONE", "DISTANCE"]),

    // Address
    addressId: z.string().nullable().optional(),

    // Distance mode
    distanceKm: emptyToUndefined,
    baseFeeUsed: emptyToUndefined,
    ratePerKmUsed: emptyToUndefined,

    // Zone mode
    zoneId: z.string().nullable().optional(),

    // Flat override
    deliveryFee: z.number().nonnegative().default(0), // final customer charge

    // Surcharges
    fuelSurcharge: emptyToUndefined,
    urgentFee: emptyToUndefined,
    nightFee: emptyToUndefined,

    // Internal cost (driver + fuel)
    internalCost: emptyToUndefined,

    // Schedule + driver
    scheduledAt: emptyStringToNull,
    driverStaffId: z.string().nullable().optional(),
    driverNotes: emptyStringToNull,
    customerNotes: emptyStringToNull,
  })
  .refine((d) => d.type === "PICKUP" || d.deliveryFee >= 0, {
    message: "Delivery fee is required for delivery type",
    path: ["deliveryFee"],
  })

export type DeliveryFormValues = z.infer<typeof DeliveryFormSchema>

// ─── Update status ────────────────────────────────────────────────

export const UpdateDeliveryStatusSchema = z.object({
  status: z.enum(DELIVERY_STATUSES),
  note: emptyStringToNull,
  deliveredAt: emptyStringToNull,
  failureReason: emptyStringToNull,
})

export type UpdateDeliveryStatusValues = z.infer<typeof UpdateDeliveryStatusSchema>

// ─── Delivery settings ────────────────────────────────────────────

export const DeliverySettingsSchema = z.object({
  defaultDeliveryMode: z.enum(["FLAT", "ZONE", "DISTANCE"]),
  defaultFlatDeliveryFee: z.number().nonnegative(),
  distanceBaseFee: z.number().nonnegative(),
  distanceRatePerKm: z.number().nonnegative(),
  bakeryAddressForGeo: emptyStringToNull,

  deliveryFuelSurcharge: z.number().nonnegative(),
  deliveryUrgentFee: z.number().nonnegative(),
  deliveryNightFee: z.number().nonnegative(),
  deliveryNightFeeStartHour: z.number().int().min(0).max(23),
  deliveryNightFeeEndHour: z.number().int().min(0).max(23),
  deliveryInternalCostPerKm: z.number().nonnegative(),
})

export type DeliverySettingsValues = z.infer<typeof DeliverySettingsSchema>

// ─── Delivery zone ────────────────────────────────────────────────

export const DeliveryZoneSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: emptyStringToNull,
  minKm: emptyToUndefined,
  maxKm: emptyToUndefined,
  flatFee: z.number().nonnegative(),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
})

export type DeliveryZoneFormValues = z.infer<typeof DeliveryZoneSchema>
