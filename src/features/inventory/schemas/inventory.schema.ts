/**
 * inventory.schema.ts — Zod validation schemas for inventory management
 *
 * Shared between:
 *  - Server actions (server-side validation)
 *  - Client forms (react-hook-form + zodResolver)
 */

import { z } from "zod"

// ── Unit definitions (mirrors MeasurementUnit enum) ───────────────

export const MEASUREMENT_UNITS = [
  "KG",
  "G",
  "LB",
  "OZ",
  "L",
  "ML",
  "FL_OZ",
  "PIECE",
  "DOZEN",
  "TSP",
  "TBSP",
  "CUP",
] as const

export type MeasurementUnitValue = (typeof MEASUREMENT_UNITS)[number]

export const UNIT_LABELS: Record<MeasurementUnitValue, string> = {
  KG: "Kilograms (kg)",
  G: "Grams (g)",
  LB: "Pounds (lb)",
  OZ: "Ounces (oz)",
  L: "Litres (L)",
  ML: "Millilitres (ml)",
  FL_OZ: "Fluid ounces (fl oz)",
  PIECE: "Piece",
  DOZEN: "Dozen",
  TSP: "Teaspoon (tsp)",
  TBSP: "Tablespoon (tbsp)",
  CUP: "Cup",
}

export const UNIT_ABBREV: Record<MeasurementUnitValue, string> = {
  KG: "kg",
  G: "g",
  LB: "lb",
  OZ: "oz",
  L: "L",
  ML: "ml",
  FL_OZ: "fl oz",
  PIECE: "pc",
  DOZEN: "doz",
  TSP: "tsp",
  TBSP: "tbsp",
  CUP: "cup",
}

// ── Transaction types for manual stock adjustments ────────────────

export const MANUAL_TX_TYPES = [
  "RESTOCK",
  "OPENING_STOCK",
  "RETURN",
  "WASTAGE",
  "WRITE_OFF",
  "MANUAL_ADJUSTMENT",
] as const

export type ManualTxType = (typeof MANUAL_TX_TYPES)[number]

export const TX_TYPE_LABELS: Record<ManualTxType, string> = {
  RESTOCK: "Restock (purchase)",
  OPENING_STOCK: "Opening stock",
  RETURN: "Supplier return",
  WASTAGE: "Wastage / spoilage",
  WRITE_OFF: "Write-off",
  MANUAL_ADJUSTMENT: "Manual adjustment",
}

/** Types that increase currentStock */
export const ADDITIVE_TX_TYPES = new Set<ManualTxType>(["RESTOCK", "OPENING_STOCK", "RETURN"])

/** Types that decrease currentStock */
export const SUBTRACTIVE_TX_TYPES = new Set<ManualTxType>(["WASTAGE", "WRITE_OFF"])

// ─────────────────────────────────────────────────────────────────
// Schemas
// ─────────────────────────────────────────────────────────────────

export const CreateIngredientSchema = z.object({
  name: z.string().min(1, "Name is required").max(100, "Name must be 100 characters or less"),
  description: z
    .string()
    .max(500, "Description must be 500 characters or less")
    .optional()
    .or(z.literal("")),
  category: z
    .string()
    .max(60, "Category must be 60 characters or less")
    .optional()
    .or(z.literal("")),
  unit: z.enum(MEASUREMENT_UNITS, { required_error: "Unit is required" }),
  costPerUnit: z.coerce
    .number({ invalid_type_error: "Enter a valid number" })
    .min(0, "Cost must be 0 or more")
    .max(99_999, "Cost seems too high"),
  currentStock: z.coerce
    .number({ invalid_type_error: "Enter a valid number" })
    .min(0, "Stock cannot be negative")
    .default(0),
  lowStockThreshold: z.coerce
    .number({ invalid_type_error: "Enter a valid number" })
    .min(0, "Threshold cannot be negative")
    .default(0),
  supplierId: z.string().optional().or(z.literal("")),
  sku: z.string().max(60, "SKU must be 60 characters or less").optional().or(z.literal("")),
})

export type CreateIngredientInput = z.infer<typeof CreateIngredientSchema>

// Update — all fields optional; currentStock excluded (use adjustStock for stock changes)
export const UpdateIngredientSchema = CreateIngredientSchema.omit({ currentStock: true }).partial()

export type UpdateIngredientInput = z.infer<typeof UpdateIngredientSchema>

export const StockAdjustSchema = z
  .object({
    type: z.enum(MANUAL_TX_TYPES, { required_error: "Select an adjustment type" }),
    quantity: z.coerce
      .number({ invalid_type_error: "Enter a valid quantity" })
      .positive("Quantity must be greater than zero"),
    /** Only required when type === "MANUAL_ADJUSTMENT" */
    direction: z.enum(["add", "remove"]).optional(),
    note: z.string().max(500, "Note must be 500 characters or less").optional().or(z.literal("")),
    reference: z
      .string()
      .max(100, "Reference must be 100 characters or less")
      .optional()
      .or(z.literal("")),
    /** Updated cost per unit — useful when restocking at a new price */
    costPerUnit: z.preprocess(
      (v) => (v === "" || v === undefined || v === null ? undefined : v),
      z.coerce.number().min(0, "Cost must be 0 or more").optional()
    ),
  })
  .refine((data) => data.type !== "MANUAL_ADJUSTMENT" || data.direction !== undefined, {
    message: "Select a direction for manual adjustment",
    path: ["direction"],
  })

export type StockAdjustInput = z.infer<typeof StockAdjustSchema>
