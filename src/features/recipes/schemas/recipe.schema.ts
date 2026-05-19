/**
 * recipe.schema.ts — Zod validation for the recipe costing module
 *
 * Shared between server actions (server-side validation)
 * and client forms (react-hook-form + zodResolver).
 */

import { z } from "zod"
import { MEASUREMENT_UNITS } from "@/features/inventory/schemas/inventory.schema"

// ─── Helper ───────────────────────────────────────────────────────

const emptyToUndefined = (v: unknown) => (v === "" || v === undefined || v === null ? undefined : v)

// ─── Predefined option lists ──────────────────────────────────────
// Using string arrays (not DB enums) so new options can be added
// without a schema migration.

export const CAKE_TYPES = [
  "Birthday Cake",
  "Wedding Cake",
  "Anniversary Cake",
  "Celebration Cake",
  "Cupcakes",
  "Layer Cake",
  "Cheesecake",
  "Tart",
  "Pastry",
  "Bread",
  "Cookies",
  "Other",
] as const

export const FLAVORS = [
  "Vanilla",
  "Chocolate",
  "Lemon",
  "Red Velvet",
  "Carrot",
  "Strawberry",
  "Coffee",
  "Salted Caramel",
  "Fruit",
  "Marble",
  "Almond",
  "Coconut",
  "Other",
] as const

export const SHAPES = [
  "Round",
  "Square",
  "Rectangle",
  "Heart",
  "Hexagon",
  "Number",
  "Letter",
  "Custom",
] as const

export const SIZES = [
  `4"`,
  `5"`,
  `6"`,
  `7"`,
  `8"`,
  `9"`,
  `10"`,
  `12"`,
  "Sheet (Quarter)",
  "Sheet (Half)",
  "Sheet (Full)",
  "Custom",
] as const

export const DECORATION_TYPES = [
  "Buttercream",
  "Fondant",
  "Ganache",
  "Cream Cheese Frosting",
  "Whipped Cream",
  "Naked Cake",
  "Semi-Naked",
  "Mirror Glaze",
  "Fresh Flowers",
  "Sugar Flowers",
  "Drip",
  "Other",
] as const

export const YIELD_UNITS = ["pieces", "servings", "loaves", "portions", "units"] as const

// ─── Ingredient sub-schema ────────────────────────────────────────

export const RecipeIngredientSchema = z.object({
  ingredientId: z.string().min(1, "Select an ingredient"),
  quantity: z.coerce
    .number({ invalid_type_error: "Enter a quantity" })
    .positive("Quantity must be greater than zero"),
  unit: z.enum(MEASUREMENT_UNITS, { required_error: "Unit is required" }),
  notes: z.string().max(200, "Note must be 200 characters or less").optional().or(z.literal("")),
})

export type RecipeIngredientInput = z.infer<typeof RecipeIngredientSchema>

// ─── Main recipe schema ───────────────────────────────────────────

export const CreateRecipeSchema = z.object({
  // Basic info
  name: z
    .string()
    .min(1, "Recipe name is required")
    .max(150, "Name must be 150 characters or less"),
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
  notes: z.string().max(2000, "Notes must be 2000 characters or less").optional().or(z.literal("")),

  // Cake descriptors (all optional strings)
  cakeType: z.string().optional().or(z.literal("")),
  flavor: z.string().optional().or(z.literal("")),
  size: z.string().optional().or(z.literal("")),
  shape: z.string().optional().or(z.literal("")),
  decorationType: z.string().optional().or(z.literal("")),
  layers: z.preprocess(emptyToUndefined, z.coerce.number().int().min(0).max(20).optional()),
  servings: z.preprocess(emptyToUndefined, z.coerce.number().int().min(0).max(500).optional()),

  // Yield
  yieldQuantity: z.coerce
    .number({ invalid_type_error: "Enter a yield quantity" })
    .positive("Yield must be greater than zero"),
  yieldUnit: z.string().min(1, "Yield unit is required"),

  // Labor (stored as minutes for precision; cost computed from rate)
  estimatedLaborMinutes: z.coerce
    .number({ invalid_type_error: "Enter labor time in minutes" })
    .int()
    .min(0, "Labor time cannot be negative")
    .max(2880, "Labor time seems too high (max 48 h)")
    .default(0),

  // Per-recipe costs (₹)
  decorationCost: z.preprocess(
    emptyToUndefined,
    z.coerce.number({ invalid_type_error: "Enter a valid cost" }).min(0).optional()
  ),
  packagingCost: z.preprocess(
    emptyToUndefined,
    z.coerce.number({ invalid_type_error: "Enter a valid cost" }).min(0).optional()
  ),
  utilitiesCost: z.preprocess(
    emptyToUndefined,
    z.coerce.number({ invalid_type_error: "Enter a valid cost" }).min(0).optional()
  ),
  overheadCost: z.preprocess(
    emptyToUndefined,
    z.coerce.number({ invalid_type_error: "Enter a valid cost" }).min(0).optional()
  ),

  // Pricing targets
  targetMarginPct: z.preprocess(
    emptyToUndefined,
    z.coerce.number().min(0).max(99, "Margin must be less than 100%").optional()
  ),
  targetMarkupPct: z.preprocess(emptyToUndefined, z.coerce.number().min(0).optional()),

  // Ingredients — always required; min 1 row
  ingredients: z.array(RecipeIngredientSchema).min(1, "Add at least one ingredient"),
})

export type CreateRecipeInput = z.infer<typeof CreateRecipeSchema>

// Update = all fields optional except ingredients (we always replace the full list)
export const UpdateRecipeSchema = CreateRecipeSchema.omit({ ingredients: true })
  .partial()
  .extend({
    ingredients: z.array(RecipeIngredientSchema).min(1, "Add at least one ingredient"),
  })

export type UpdateRecipeInput = z.infer<typeof UpdateRecipeSchema>
