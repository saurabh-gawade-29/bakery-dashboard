/**
 * product.schema.ts — Zod validation for the Product / Cake Catalog module
 *
 * Shared between server actions (server-side validation)
 * and client forms (react-hook-form + zodResolver).
 */

import { z } from "zod"
import { FLAVORS, SIZES } from "@/features/recipes/schemas/recipe.schema"

export { FLAVORS, SIZES }

// ─── Helper ───────────────────────────────────────────────────────

const emptyToUndefined = (v: unknown) => (v === "" || v === undefined || v === null ? undefined : v)

// ─── Pricing mode ─────────────────────────────────────────────────

export const PRICING_MODES = ["MARKUP", "MARGIN", "MANUAL"] as const
export type PricingModeValue = (typeof PRICING_MODES)[number]

// ─── Product categories (string array, not DB enum) ───────────────

export const PRODUCT_CATEGORIES = [
  "Celebration Cakes",
  "Wedding Cakes",
  "Birthday Cakes",
  "Cupcakes",
  "Cheesecakes",
  "Tarts & Pastries",
  "Bread & Savoury",
  "Cookies & Biscuits",
  "Seasonal",
  "Other",
] as const

// ─── Variant schema ───────────────────────────────────────────────

export const VariantSchema = z.object({
  label: z.string().min(1, "Label is required").max(120),
  description: z.string().max(500).optional(),
  flavor: z.string().optional(),
  size: z.string().optional(),
  sku: z.string().max(80).optional(),
  recipeId: z.string().optional(),
  recipeMultiplier: z.preprocess(
    emptyToUndefined,
    z.coerce.number().positive("Multiplier must be > 0").default(1)
  ),
  pricingMode: z.enum(["MARKUP", "MARGIN", "MANUAL"]).default("MARKUP"),
  markupPct: z.preprocess(emptyToUndefined, z.coerce.number().min(0).max(9999).optional()),
  targetMarginPct: z.preprocess(emptyToUndefined, z.coerce.number().min(0).max(99.99).optional()),
  manualPrice: z.preprocess(emptyToUndefined, z.coerce.number().min(0).optional()),
  isActive: z.boolean().default(true),
  sortOrder: z.preprocess(emptyToUndefined, z.coerce.number().int().default(0)),
})

// ─── Create schema ────────────────────────────────────────────────

export const CreateProductSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  description: z.string().max(1000).optional(),
  category: z.string().max(100).optional(),
  imageUrl: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  tags: z.array(z.string()).default([]),
  isActive: z.boolean().default(true),
  variants: z.array(VariantSchema).min(1, "At least one variant is required"),
})

// ─── Update schema ────────────────────────────────────────────────

export const UpdateProductSchema = CreateProductSchema.omit({ variants: true })
  .partial()
  .extend({
    variants: z.array(VariantSchema).min(1, "At least one variant is required"),
  })

// ─── Inferred types ───────────────────────────────────────────────

export type VariantInput = z.infer<typeof VariantSchema>
export type CreateProductInput = z.infer<typeof CreateProductSchema>
export type UpdateProductInput = z.infer<typeof UpdateProductSchema>
