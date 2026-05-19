import { z } from "zod"

// ─── Profile ─────────────────────────────────────────────────────

export const ProfileSchema = z.object({
  businessName: z.string().min(1, "Business name is required"),
  addressLine1: z.string().optional().nullable(),
  addressLine2: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  county: z.string().optional().nullable(),
  postcode: z.string().optional().nullable(),
  country: z.string().default("IN"),
  phone: z.string().optional().nullable(),
  email: z.string().email("Invalid email").optional().nullable().or(z.literal("")),
  website: z.string().url("Invalid URL").optional().nullable().or(z.literal("")),
  vatNumber: z.string().optional().nullable(),
})
export type ProfileInput = z.infer<typeof ProfileSchema>

// ─── Branding (invoice appearance) ───────────────────────────────

export const BrandingSchema = z.object({
  invoicePrefix: z.string().min(1, "Prefix required").max(10),
  taxLabel: z.string().min(1, "Tax label required").max(20),
  bankName: z.string().optional().nullable(),
  bankAccountName: z.string().optional().nullable(),
  bankSortCode: z.string().optional().nullable(),
  bankAccountNumber: z.string().optional().nullable(),
  bankIban: z.string().optional().nullable(),
  bankSwift: z.string().optional().nullable(),
  paymentInstructions: z.string().optional().nullable(),
})
export type BrandingInput = z.infer<typeof BrandingSchema>

// ─── Pricing & Financials ─────────────────────────────────────────

export const PricingSchema = z.object({
  currency: z.string().length(3, "Must be a 3-letter currency code"),
  locale: z.string().min(2),
  defaultTaxRate: z.coerce.number().min(0).max(100),
  hourlyLaborRate: z.coerce.number().min(0),
  monthlyOverheadCost: z.coerce.number().min(0),
  estimatedMonthlyUnits: z.coerce.number().int().min(1),
})
export type PricingInput = z.infer<typeof PricingSchema>

// ─── User role update ─────────────────────────────────────────────

export const UpdateUserRoleSchema = z.object({
  userId: z.string().cuid(),
  role: z.enum(["ADMIN", "STAFF"]),
  isActive: z.boolean(),
})
export type UpdateUserRoleInput = z.infer<typeof UpdateUserRoleSchema>
