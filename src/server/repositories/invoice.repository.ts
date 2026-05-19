/**
 * invoice.repository.ts — All database access for Invoices, InvoiceItems, and Payments.
 *
 * Never import from client components or pages.
 * All Decimal / Date values are serialized here.
 */

import { db } from "@/server/db"
import type { DiscountType, InvoiceStatus, PaymentMethod, Prisma } from "@prisma/client"
import { deriveInvoiceStatus } from "@/features/invoices/lib/invoice.calculations"

// ─── Exported types ───────────────────────────────────────────────

export type BusinessSnapshot = {
  name: string
  logoUrl: string | null
  email: string | null
  phone: string | null
  website: string | null
  addressLine1: string | null
  addressLine2: string | null
  city: string | null
  county: string | null
  postcode: string | null
  country: string
  vatNumber: string | null
  bankName: string | null
  bankAccountName: string | null
  bankSortCode: string | null
  bankAccountNumber: string | null
  bankIban: string | null
  bankSwift: string | null
  paymentInstructions: string | null
  currency: string
  taxLabel: string
}

export type InvoiceItemRow = {
  id: string
  description: string
  quantity: number
  unitPrice: number
  lineTotal: number
  sortOrder: number
}

export type PaymentRow = {
  id: string
  amount: number
  method: string
  reference: string | null
  paidAt: string
  notes: string | null
  recordedByName: string | null
}

export type InvoiceSummary = {
  id: string
  invoiceNumber: string
  orderId: string
  orderNumber: string
  customerId: string
  customerName: string
  status: InvoiceStatus
  issuedAt: string
  dueDate: string | null
  totalAmount: number
  amountPaid: number
  balanceDue: number
  createdAt: string
  updatedAt: string
}

export type InvoiceDetail = {
  id: string
  invoiceNumber: string
  orderId: string
  orderNumber: string
  customerId: string
  customerName: string
  customerEmail: string | null
  customerPhone: string | null
  status: InvoiceStatus
  issuedAt: string
  dueDate: string | null
  subtotal: number
  deliveryFee: number
  discountType: DiscountType | null
  discountValue: number
  discountAmount: number
  taxLabel: string
  taxRate: number
  taxAmount: number
  totalAmount: number
  amountPaid: number
  balanceDue: number
  notes: string | null
  createdByName: string | null
  businessSnapshot: BusinessSnapshot | null
  items: InvoiceItemRow[]
  payments: PaymentRow[]
  createdAt: string
  updatedAt: string
}

// ─── Helpers ──────────────────────────────────────────────────────

async function captureBusinessSnapshot(): Promise<BusinessSnapshot | null> {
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

async function generateInvoiceNumber(tx: Prisma.TransactionClient): Promise<string> {
  const settings = await tx.businessSettings.findUnique({
    where: { id: "singleton" },
    select: { invoicePrefix: true, invoiceNextNumber: true },
  })
  const prefix = settings?.invoicePrefix ?? "INV"
  const next = settings?.invoiceNextNumber ?? 1
  const number = `${prefix}-${String(next).padStart(4, "0")}`
  await tx.businessSettings.upsert({
    where: { id: "singleton" },
    create: { id: "singleton", invoiceNextNumber: next + 1 },
    update: { invoiceNextNumber: next + 1 },
  })
  return number
}

function serializeItem(item: {
  id: string
  description: string
  quantity: number
  unitPrice: Prisma.Decimal
  lineTotal: Prisma.Decimal
  sortOrder: number
}): InvoiceItemRow {
  return {
    id: item.id,
    description: item.description,
    quantity: item.quantity,
    unitPrice: Number(item.unitPrice),
    lineTotal: Number(item.lineTotal),
    sortOrder: item.sortOrder,
  }
}

function serializePayment(p: {
  id: string
  amount: Prisma.Decimal
  method: PaymentMethod
  reference: string | null
  paidAt: Date
  notes: string | null
  recordedBy: { name: string | null } | null
}): PaymentRow {
  return {
    id: p.id,
    amount: Number(p.amount),
    method: p.method,
    reference: p.reference,
    paidAt: p.paidAt.toISOString(),
    notes: p.notes,
    recordedByName: p.recordedBy?.name ?? null,
  }
}

function parseSnapshot(raw: Prisma.JsonValue | null): BusinessSnapshot | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null
  return raw as unknown as BusinessSnapshot
}

// ─── Repository ───────────────────────────────────────────────────

export const invoiceRepository = {
  // ── findMany ────────────────────────────────────────────────────

  async findMany(opts?: { status?: InvoiceStatus; search?: string }): Promise<InvoiceSummary[]> {
    const where: Prisma.InvoiceWhereInput = {}
    if (opts?.status) where.status = opts.status
    if (opts?.search) {
      const q = opts.search.trim()
      where.OR = [
        { invoiceNumber: { contains: q } },
        { order: { orderNumber: { contains: q } } },
        { customer: { name: { contains: q } } },
      ]
    }

    const rows = await db.invoice.findMany({
      where,
      orderBy: { issuedAt: "desc" },
      select: {
        id: true,
        invoiceNumber: true,
        orderId: true,
        customerId: true,
        status: true,
        issuedAt: true,
        dueDate: true,
        totalAmount: true,
        amountPaid: true,
        balanceDue: true,
        createdAt: true,
        updatedAt: true,
        order: { select: { orderNumber: true } },
        customer: { select: { name: true } },
      },
    })

    return rows.map((r) => ({
      id: r.id,
      invoiceNumber: r.invoiceNumber,
      orderId: r.orderId,
      orderNumber: r.order.orderNumber,
      customerId: r.customerId,
      customerName: r.customer.name,
      status: r.status,
      issuedAt: r.issuedAt.toISOString(),
      dueDate: r.dueDate?.toISOString() ?? null,
      totalAmount: Number(r.totalAmount),
      amountPaid: Number(r.amountPaid),
      balanceDue: Number(r.balanceDue),
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    }))
  },

  // ── findById ────────────────────────────────────────────────────

  async findById(id: string): Promise<InvoiceDetail | null> {
    const inv = await db.invoice.findUnique({
      where: { id },
      select: {
        id: true,
        invoiceNumber: true,
        orderId: true,
        customerId: true,
        status: true,
        issuedAt: true,
        dueDate: true,
        subtotal: true,
        deliveryFee: true,
        discountType: true,
        discountValue: true,
        discountAmount: true,
        taxLabel: true,
        taxRate: true,
        taxAmount: true,
        totalAmount: true,
        amountPaid: true,
        balanceDue: true,
        notes: true,
        businessSnapshot: true,
        createdAt: true,
        updatedAt: true,
        order: { select: { orderNumber: true } },
        customer: { select: { name: true, email: true, phone: true } },
        createdBy: { select: { name: true } },
        items: {
          orderBy: { sortOrder: "asc" },
          select: {
            id: true,
            description: true,
            quantity: true,
            unitPrice: true,
            lineTotal: true,
            sortOrder: true,
          },
        },
        payments: {
          orderBy: { paidAt: "desc" },
          select: {
            id: true,
            amount: true,
            method: true,
            reference: true,
            paidAt: true,
            notes: true,
            recordedBy: { select: { name: true } },
          },
        },
      },
    })

    if (!inv) return null

    return {
      id: inv.id,
      invoiceNumber: inv.invoiceNumber,
      orderId: inv.orderId,
      orderNumber: inv.order.orderNumber,
      customerId: inv.customerId,
      customerName: inv.customer.name,
      customerEmail: inv.customer.email,
      customerPhone: inv.customer.phone,
      status: inv.status,
      issuedAt: inv.issuedAt.toISOString(),
      dueDate: inv.dueDate?.toISOString() ?? null,
      subtotal: Number(inv.subtotal),
      deliveryFee: Number(inv.deliveryFee),
      discountType: inv.discountType,
      discountValue: Number(inv.discountValue),
      discountAmount: Number(inv.discountAmount),
      taxLabel: inv.taxLabel,
      taxRate: Number(inv.taxRate),
      taxAmount: Number(inv.taxAmount),
      totalAmount: Number(inv.totalAmount),
      amountPaid: Number(inv.amountPaid),
      balanceDue: Number(inv.balanceDue),
      notes: inv.notes,
      createdByName: inv.createdBy?.name ?? null,
      businessSnapshot: parseSnapshot(inv.businessSnapshot),
      items: inv.items.map(serializeItem),
      payments: inv.payments.map(serializePayment),
      createdAt: inv.createdAt.toISOString(),
      updatedAt: inv.updatedAt.toISOString(),
    }
  },

  // ── findByOrderId ─────────────────────────────────────────────

  async findByOrderId(orderId: string): Promise<InvoiceSummary | null> {
    const inv = await db.invoice.findUnique({
      where: { orderId },
      select: {
        id: true,
        invoiceNumber: true,
        orderId: true,
        customerId: true,
        status: true,
        issuedAt: true,
        dueDate: true,
        totalAmount: true,
        amountPaid: true,
        balanceDue: true,
        createdAt: true,
        updatedAt: true,
        order: { select: { orderNumber: true } },
        customer: { select: { name: true } },
      },
    })
    if (!inv) return null
    return {
      id: inv.id,
      invoiceNumber: inv.invoiceNumber,
      orderId: inv.orderId,
      orderNumber: inv.order.orderNumber,
      customerId: inv.customerId,
      customerName: inv.customer.name,
      status: inv.status,
      issuedAt: inv.issuedAt.toISOString(),
      dueDate: inv.dueDate?.toISOString() ?? null,
      totalAmount: Number(inv.totalAmount),
      amountPaid: Number(inv.amountPaid),
      balanceDue: Number(inv.balanceDue),
      createdAt: inv.createdAt.toISOString(),
      updatedAt: inv.updatedAt.toISOString(),
    }
  },

  // ── create ───────────────────────────────────────────────────────

  async create(data: {
    orderId: string
    createdById: string | null
    dueDate: string | null
    notes: string | null
    deliveryFee: number
    discountType: "FIXED" | "PERCENTAGE" | null
    discountValue: number
    discountAmount: number
    taxLabel: string
    taxRate: number
    taxAmount: number
    subtotal: number
    totalAmount: number
    items: Array<{
      description: string
      quantity: number
      unitPrice: number
      lineTotal: number
      sortOrder: number
    }>
  }): Promise<InvoiceDetail> {
    const [snapshot, order] = await Promise.all([
      captureBusinessSnapshot(),
      db.order.findUniqueOrThrow({
        where: { id: data.orderId },
        select: { customerId: true },
      }),
    ])

    const invoice = await db.$transaction(async (tx) => {
      const invoiceNumber = await generateInvoiceNumber(tx)
      const inv = await tx.invoice.create({
        data: {
          invoiceNumber,
          orderId: data.orderId,
          customerId: order.customerId,
          createdById: data.createdById,
          dueDate: data.dueDate ? new Date(data.dueDate) : null,
          notes: data.notes,
          subtotal: data.subtotal,
          deliveryFee: data.deliveryFee,
          discountType: data.discountType ?? null,
          discountValue: data.discountValue,
          discountAmount: data.discountAmount,
          taxLabel: data.taxLabel,
          taxRate: data.taxRate,
          taxAmount: data.taxAmount,
          totalAmount: data.totalAmount,
          amountPaid: 0,
          balanceDue: data.totalAmount,
          status: "DRAFT",
          businessSnapshot: snapshot ?? undefined,
          items: {
            create: data.items.map((item) => ({
              description: item.description,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              lineTotal: item.lineTotal,
              sortOrder: item.sortOrder,
            })),
          },
        },
        select: { id: true },
      })
      return inv
    })

    return (await invoiceRepository.findById(invoice.id))!
  },

  // ── update (notes / dueDate only) ────────────────────────────────

  async update(
    id: string,
    data: {
      dueDate?: string | null
      notes?: string | null
    }
  ): Promise<InvoiceDetail> {
    await db.invoice.update({
      where: { id },
      data: {
        dueDate:
          data.dueDate !== undefined ? (data.dueDate ? new Date(data.dueDate) : null) : undefined,
        notes: data.notes !== undefined ? data.notes : undefined,
      },
    })
    return (await invoiceRepository.findById(id))!
  },

  // ── updateStatus ─────────────────────────────────────────────────

  async updateStatus(id: string, status: InvoiceStatus): Promise<InvoiceDetail> {
    await db.invoice.update({ where: { id }, data: { status } })
    return (await invoiceRepository.findById(id))!
  },

  // ── recordPayment ─────────────────────────────────────────────────

  async recordPayment(data: {
    invoiceId: string
    amount: number
    method: PaymentMethod
    reference: string | null
    paidAt: string | null
    notes: string | null
    recordedById: string | null
  }): Promise<InvoiceDetail> {
    await db.$transaction(async (tx) => {
      // Create payment record
      await tx.payment.create({
        data: {
          invoiceId: data.invoiceId,
          amount: data.amount,
          method: data.method,
          reference: data.reference,
          paidAt: data.paidAt ? new Date(data.paidAt) : new Date(),
          recordedById: data.recordedById,
          notes: data.notes,
        },
      })

      // Recalculate amountPaid and balanceDue
      const agg = await tx.payment.aggregate({
        where: { invoiceId: data.invoiceId },
        _sum: { amount: true },
      })
      const amountPaid = Number(agg._sum.amount ?? 0)

      const invoice = await tx.invoice.findUniqueOrThrow({
        where: { id: data.invoiceId },
        select: { totalAmount: true },
      })
      const totalAmount = Number(invoice.totalAmount)
      const balanceDue = Math.max(0, totalAmount - amountPaid)

      // Auto-update status
      const newStatus = deriveInvoiceStatus(totalAmount, amountPaid)

      await tx.invoice.update({
        where: { id: data.invoiceId },
        data: { amountPaid, balanceDue, status: newStatus },
      })
    })

    return (await invoiceRepository.findById(data.invoiceId))!
  },

  // ── deletePayment ────────────────────────────────────────────────

  async deletePayment(paymentId: string): Promise<InvoiceDetail> {
    const payment = await db.payment.findUniqueOrThrow({
      where: { id: paymentId },
      select: { invoiceId: true },
    })
    await db.payment.delete({ where: { id: paymentId } })

    // Recalculate
    const agg = await db.payment.aggregate({
      where: { invoiceId: payment.invoiceId },
      _sum: { amount: true },
    })
    const amountPaid = Number(agg._sum.amount ?? 0)
    const invoice = await db.invoice.findUniqueOrThrow({
      where: { id: payment.invoiceId },
      select: { totalAmount: true },
    })
    const totalAmount = Number(invoice.totalAmount)
    const balanceDue = Math.max(0, totalAmount - amountPaid)
    const newStatus = amountPaid === 0 ? "ISSUED" : deriveInvoiceStatus(totalAmount, amountPaid)

    await db.invoice.update({
      where: { id: payment.invoiceId },
      data: { amountPaid, balanceDue, status: newStatus as InvoiceStatus },
    })

    return (await invoiceRepository.findById(payment.invoiceId))!
  },
}
