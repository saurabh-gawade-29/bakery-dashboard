import { db } from "@/server/db"
import type { Role } from "@prisma/client"

// ─── Business Settings ────────────────────────────────────────────

export type BusinessSettingsRow = {
  id: string
  businessName: string
  logoUrl: string | null
  addressLine1: string | null
  addressLine2: string | null
  city: string | null
  county: string | null
  postcode: string | null
  country: string
  phone: string | null
  email: string | null
  website: string | null
  vatNumber: string | null

  bankName: string | null
  bankAccountName: string | null
  bankSortCode: string | null
  bankAccountNumber: string | null
  bankIban: string | null
  bankSwift: string | null
  paymentInstructions: string | null

  currency: string
  locale: string
  defaultTaxRate: number
  taxLabel: string

  invoicePrefix: string
  invoiceNextNumber: number
  orderPrefix: string
  orderNextNumber: number

  hourlyLaborRate: number
  monthlyOverheadCost: number
  estimatedMonthlyUnits: number

  defaultDeliveryMode: string
  defaultFlatDeliveryFee: number
  distanceBaseFee: number
  distanceRatePerKm: number
  bakeryAddressForGeo: string | null

  deliveryFuelSurcharge: number
  deliveryUrgentFee: number
  deliveryNightFee: number
  deliveryNightFeeStartHour: number
  deliveryNightFeeEndHour: number
  deliveryInternalCostPerKm: number

  updatedAt: string
}

export async function getBusinessSettings(): Promise<BusinessSettingsRow> {
  const settings = await db.businessSettings.upsert({
    where: { id: "singleton" },
    create: { id: "singleton" },
    update: {},
  })

  return {
    id: settings.id,
    businessName: settings.businessName,
    logoUrl: settings.logoUrl,
    addressLine1: settings.addressLine1,
    addressLine2: settings.addressLine2,
    city: settings.city,
    county: settings.county,
    postcode: settings.postcode,
    country: settings.country,
    phone: settings.phone,
    email: settings.email,
    website: settings.website,
    vatNumber: settings.vatNumber,

    bankName: settings.bankName,
    bankAccountName: settings.bankAccountName,
    bankSortCode: settings.bankSortCode,
    bankAccountNumber: settings.bankAccountNumber,
    bankIban: settings.bankIban,
    bankSwift: settings.bankSwift,
    paymentInstructions: settings.paymentInstructions,

    currency: settings.currency,
    locale: settings.locale,
    defaultTaxRate: Number(settings.defaultTaxRate),
    taxLabel: settings.taxLabel,

    invoicePrefix: settings.invoicePrefix,
    invoiceNextNumber: settings.invoiceNextNumber,
    orderPrefix: settings.orderPrefix,
    orderNextNumber: settings.orderNextNumber,

    hourlyLaborRate: Number(settings.hourlyLaborRate),
    monthlyOverheadCost: Number(settings.monthlyOverheadCost),
    estimatedMonthlyUnits: settings.estimatedMonthlyUnits,

    defaultDeliveryMode: settings.defaultDeliveryMode,
    defaultFlatDeliveryFee: Number(settings.defaultFlatDeliveryFee),
    distanceBaseFee: Number(settings.distanceBaseFee),
    distanceRatePerKm: Number(settings.distanceRatePerKm),
    bakeryAddressForGeo: settings.bakeryAddressForGeo,

    deliveryFuelSurcharge: Number(settings.deliveryFuelSurcharge),
    deliveryUrgentFee: Number(settings.deliveryUrgentFee),
    deliveryNightFee: Number(settings.deliveryNightFee),
    deliveryNightFeeStartHour: settings.deliveryNightFeeStartHour,
    deliveryNightFeeEndHour: settings.deliveryNightFeeEndHour,
    deliveryInternalCostPerKm: Number(settings.deliveryInternalCostPerKm),

    updatedAt: settings.updatedAt.toISOString(),
  }
}

// ─── Users ────────────────────────────────────────────────────────

export type UserRow = {
  id: string
  name: string
  email: string
  role: Role
  isActive: boolean
  createdAt: string
  lastLoginAt: string | null
}

export async function getAllUsers(): Promise<UserRow[]> {
  const users = await db.user.findMany({
    orderBy: [{ role: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      lastLoginAt: true,
    },
  })

  return users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    isActive: u.isActive,
    createdAt: u.createdAt.toISOString(),
    lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
  }))
}
