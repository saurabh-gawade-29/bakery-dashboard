/**
 * customer.schema.ts — Zod validation for the Customer Management module
 *
 * Shared between server actions (server-side validation)
 * and client forms (react-hook-form + zodResolver).
 */

import { z } from "zod"
import { FLAVORS } from "@/features/recipes/schemas/recipe.schema"

export { FLAVORS }

// ─── Common allergens (string array, not DB enum) ─────────────────

export const COMMON_ALLERGENS = [
  "Gluten",
  "Dairy",
  "Eggs",
  "Nuts",
  "Peanuts",
  "Soy",
  "Sesame",
  "Shellfish",
  "Fish",
  "Sulphites",
] as const

// ─── Helper ───────────────────────────────────────────────────────

const emptyToUndefined = (v: unknown) => (v === "" || v === undefined || v === null ? undefined : v)

// ─── Address sub-schema ───────────────────────────────────────────

export const AddressSchema = z.object({
  id: z.string().optional(), // present for existing addresses
  label: z.string().min(1, "Label is required").max(60).default("Home"),
  line1: z.string().min(1, "Address line 1 is required").max(200),
  line2: z.string().max(200).optional(),
  city: z.string().min(1, "City is required").max(100),
  county: z.string().max(100).optional(),
  postcode: z.string().min(1, "Postcode is required").max(20),
  country: z.string().min(2).max(2).default("GB"),
  isDefault: z.boolean().default(false),
})

// ─── Customer schemas ─────────────────────────────────────────────

export const CreateCustomerSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  email: z.preprocess(emptyToUndefined, z.string().email("Must be a valid email").optional()),
  phone: z.preprocess(emptyToUndefined, z.string().max(30).optional()),
  notes: z.preprocess(emptyToUndefined, z.string().max(2000).optional()),
  tags: z.array(z.string()).default([]),

  // Preferences
  preferredFlavors: z.array(z.string()).default([]),
  allergies: z.array(z.string()).default([]),
  marketingOptIn: z.boolean().default(false),
  birthday: z.preprocess(emptyToUndefined, z.string().optional()), // "YYYY-MM-DD"

  isActive: z.boolean().default(true),
  addresses: z.array(AddressSchema).default([]),
})

export const UpdateCustomerSchema = CreateCustomerSchema.partial().extend({
  addresses: z.array(AddressSchema).default([]),
})

// ─── Address-only schemas (for separate address actions) ──────────

export const AddAddressSchema = AddressSchema.omit({ id: true })
export const UpdateAddressSchema = AddressSchema.omit({ id: true })

// ─── Inferred types ───────────────────────────────────────────────

export type AddressInput = z.infer<typeof AddressSchema>
export type CreateCustomerInput = z.infer<typeof CreateCustomerSchema>
export type UpdateCustomerInput = z.infer<typeof UpdateCustomerSchema>
export type AddAddressInput = z.infer<typeof AddAddressSchema>
export type UpdateAddressInput = z.infer<typeof UpdateAddressSchema>
