/**
 * invoice.queries.ts — Server-side data fetching for the invoice module.
 * Run inside React Server Components. NOT server actions.
 */

import { invoiceRepository } from "@/server/repositories/invoice.repository"
import type {
  InvoiceSummary,
  InvoiceDetail,
  BusinessSnapshot,
} from "@/server/repositories/invoice.repository"
import type { InvoiceStatus } from "@prisma/client"
import { db } from "@/server/db"

export type { InvoiceSummary, InvoiceDetail, BusinessSnapshot }

export async function getInvoices(opts?: {
  status?: InvoiceStatus
  search?: string
}): Promise<InvoiceSummary[]> {
  return invoiceRepository.findMany(opts)
}

export async function getInvoice(id: string): Promise<InvoiceDetail | null> {
  return invoiceRepository.findById(id)
}

export async function getInvoiceForOrder(orderId: string): Promise<InvoiceSummary | null> {
  return invoiceRepository.findByOrderId(orderId)
}

/** Fetch the current BusinessSettings as a snapshot (for quotation PDFs). */
export async function getBusinessSnapshot(): Promise<BusinessSnapshot | null> {
  const s = await db.businessSettings.findUnique({
    where: { id: "singleton" },
    select: {
      businessName: true,
      logoUrl: true,
      email: true,
      phone: true,
      website: true,
      addressLine1: true,
      addressLine2: true,
      city: true,
      county: true,
      postcode: true,
      country: true,
      vatNumber: true,
      bankName: true,
      bankAccountName: true,
      bankSortCode: true,
      bankAccountNumber: true,
      bankIban: true,
      bankSwift: true,
      paymentInstructions: true,
      currency: true,
      taxLabel: true,
    },
  })
  if (!s) return null
  return {
    name: s.businessName,
    logoUrl: s.logoUrl,
    email: s.email,
    phone: s.phone,
    website: s.website,
    addressLine1: s.addressLine1,
    addressLine2: s.addressLine2,
    city: s.city,
    county: s.county,
    postcode: s.postcode,
    country: s.country,
    vatNumber: s.vatNumber,
    bankName: s.bankName,
    bankAccountName: s.bankAccountName,
    bankSortCode: s.bankSortCode,
    bankAccountNumber: s.bankAccountNumber,
    bankIban: s.bankIban,
    bankSwift: s.bankSwift,
    paymentInstructions: s.paymentInstructions,
    currency: s.currency,
    taxLabel: s.taxLabel,
  }
}
