/**
 * order.repository.ts — All database access for Orders
 *
 * Called by:
 *  - features/orders/queries/order.queries.ts
 *  - features/orders/actions/order.actions.ts
 *
 * Never import this from client components or pages.
 * Pricing snapshots are set at creation and never updated from ingredient/recipe changes.
 * All Decimal/Date values are serialized to number/string here.
 */

import { db } from "@/server/db"
import type { DiscountType, OrderStatus, Prisma, PrismaClient } from "@prisma/client"
import { computeOrderTotals } from "@/features/orders/lib/order.calculations"

type TxClient = Omit<
  PrismaClient,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>

// ─── Serialized output types ──────────────────────────────────────

export type OrderStatusHistoryRow = {
  id: string
  fromStatus: OrderStatus | null
  toStatus: OrderStatus
  changedById: string | null
  changedByName: string | null
  note: string | null
  createdAt: string
}

export type OrderItemRow = {
  id: string
  productVariantId: string | null
  productNameSnapshot: string
  variantLabelSnapshot: string | null
  recipeNameSnapshot: string | null
  recipeMultiplierUsed: number | null
  quantity: number
  unitPriceSnapshot: number
  unitPriceOverride: number | null
  effectiveUnitPrice: number // override if set, else snapshot
  lineTotal: number
  ingredientCostSnapshot: number
  laborCostSnapshot: number
  overheadCostSnapshot: number
  totalCostSnapshot: number
  cakeMessage: string | null
  isAddon: boolean
  customDescription: string | null
  notes: string | null
  createdAt: string
}

export type OrderSummary = {
  id: string
  orderNumber: string
  customerId: string
  customerName: string
  status: OrderStatus
  eventDate: string | null
  dueDate: string | null
  totalAmount: number | null
  depositAmount: number
  depositPaid: boolean
  balanceDue: number | null
  itemCount: number
  createdAt: string
  updatedAt: string
}

export type OrderDetail = {
  id: string
  orderNumber: string
  customerId: string
  customerName: string
  customerEmail: string | null
  customerPhone: string | null
  status: OrderStatus
  eventDate: string | null
  dueDate: string | null
  staffId: string | null
  staffName: string | null
  createdById: string | null
  depositAmount: number
  depositPaid: boolean
  discountType: DiscountType | null
  discountValue: number | null
  subtotal: number | null
  deliveryFee: number | null
  discountAmount: number | null
  taxRate: number | null
  taxAmount: number | null
  totalAmount: number | null
  balanceDue: number | null
  customerNotes: string | null
  internalNotes: string | null
  stockDeducted: boolean
  items: OrderItemRow[]
  statusHistory: OrderStatusHistoryRow[]
  createdAt: string
  updatedAt: string
}

export type StaffOption = {
  id: string
  name: string
}

export type ProductVariantOption = {
  id: string
  productName: string
  variantLabel: string
  sku: string | null
  flavor: string | null
  size: string | null
  basePrice: number | null // computed from recipe + pricing mode
  ingredientCost: number
  laborCost: number
  overheadCost: number
  totalCost: number
}

// ─── Helpers ──────────────────────────────────────────────────────

function serializeItem(item: {
  id: string
  productVariantId: string | null
  productNameSnapshot: string
  variantLabelSnapshot: string | null
  recipeNameSnapshot: string | null
  recipeMultiplierUsed: Prisma.Decimal | null
  quantity: number
  unitPriceSnapshot: Prisma.Decimal
  unitPriceOverride: Prisma.Decimal | null
  ingredientCostSnapshot: Prisma.Decimal
  laborCostSnapshot: Prisma.Decimal
  overheadCostSnapshot: Prisma.Decimal
  totalCostSnapshot: Prisma.Decimal
  cakeMessage: string | null
  isAddon: boolean
  customDescription: string | null
  notes: string | null
  createdAt: Date
}): OrderItemRow {
  const unitPriceSnapshot = Number(item.unitPriceSnapshot)
  const unitPriceOverride = item.unitPriceOverride ? Number(item.unitPriceOverride) : null
  const effectiveUnitPrice = unitPriceOverride ?? unitPriceSnapshot
  return {
    id: item.id,
    productVariantId: item.productVariantId,
    productNameSnapshot: item.productNameSnapshot,
    variantLabelSnapshot: item.variantLabelSnapshot,
    recipeNameSnapshot: item.recipeNameSnapshot,
    recipeMultiplierUsed: item.recipeMultiplierUsed ? Number(item.recipeMultiplierUsed) : null,
    quantity: item.quantity,
    unitPriceSnapshot,
    unitPriceOverride,
    effectiveUnitPrice,
    lineTotal: effectiveUnitPrice * item.quantity,
    ingredientCostSnapshot: Number(item.ingredientCostSnapshot),
    laborCostSnapshot: Number(item.laborCostSnapshot),
    overheadCostSnapshot: Number(item.overheadCostSnapshot),
    totalCostSnapshot: Number(item.totalCostSnapshot),
    cakeMessage: item.cakeMessage,
    isAddon: item.isAddon,
    customDescription: item.customDescription,
    notes: item.notes,
    createdAt: item.createdAt.toISOString(),
  }
}

function serializeHistory(h: {
  id: string
  fromStatus: OrderStatus | null
  toStatus: OrderStatus
  changedById: string | null
  changedBy: { name: string } | null
  note: string | null
  createdAt: Date
}): OrderStatusHistoryRow {
  return {
    id: h.id,
    fromStatus: h.fromStatus,
    toStatus: h.toStatus,
    changedById: h.changedById,
    changedByName: h.changedBy?.name ?? null,
    note: h.note,
    createdAt: h.createdAt.toISOString(),
  }
}

const ORDER_ITEM_SELECT = {
  id: true,
  productVariantId: true,
  productNameSnapshot: true,
  variantLabelSnapshot: true,
  recipeNameSnapshot: true,
  recipeMultiplierUsed: true,
  quantity: true,
  unitPriceSnapshot: true,
  unitPriceOverride: true,
  ingredientCostSnapshot: true,
  laborCostSnapshot: true,
  overheadCostSnapshot: true,
  totalCostSnapshot: true,
  cakeMessage: true,
  isAddon: true,
  customDescription: true,
  notes: true,
  createdAt: true,
} satisfies Prisma.OrderItemSelect

const ORDER_STATUS_HISTORY_SELECT = {
  id: true,
  fromStatus: true,
  toStatus: true,
  changedById: true,
  changedBy: { select: { name: true } },
  note: true,
  createdAt: true,
} satisfies Prisma.OrderStatusHistorySelect

// ─── Order write data types ───────────────────────────────────────

export type OrderItemWriteData = {
  productVariantId?: string | null
  productNameSnapshot: string
  variantLabelSnapshot?: string | null
  recipeNameSnapshot?: string | null
  recipeMultiplierUsed?: number | null
  quantity: number
  unitPriceSnapshot: number
  unitPriceOverride?: number | null
  ingredientCostSnapshot?: number
  laborCostSnapshot?: number
  overheadCostSnapshot?: number
  totalCostSnapshot?: number
  cakeMessage?: string | null
  isAddon?: boolean
  customDescription?: string | null
  notes?: string | null
}

export type OrderWriteData = {
  customerId: string
  status?: OrderStatus
  eventDate?: string | null
  dueDate?: string | null
  staffId?: string | null
  depositAmount?: number
  depositPaid?: boolean
  discountType?: DiscountType | null
  discountValue?: number | null
  deliveryFee?: number | null
  taxRate?: number | null
  customerNotes?: string | null
  internalNotes?: string | null
  items: OrderItemWriteData[]
}

// ─── Generate order number ─────────────────────────────────────────

async function generateOrderNumber(tx: TxClient): Promise<string> {
  const settings = await tx.businessSettings.findUnique({
    where: { id: "singleton" },
    select: { orderPrefix: true, orderNextNumber: true },
  })

  const prefix = settings?.orderPrefix ?? "ORD"
  const next = settings?.orderNextNumber ?? 1
  const orderNumber = `${prefix}-${String(next).padStart(4, "0")}`

  await tx.businessSettings.update({
    where: { id: "singleton" },
    data: { orderNextNumber: next + 1 },
  })

  return orderNumber
}

// ─── Recompute and persist totals ─────────────────────────────────

async function persistTotals(tx: TxClient, orderId: string): Promise<void> {
  const order = await tx.order.findUnique({
    where: { id: orderId },
    select: {
      depositAmount: true,
      depositPaid: true,
      discountType: true,
      discountValue: true,
      deliveryFee: true,
      taxRate: true,
      items: {
        select: {
          quantity: true,
          unitPriceSnapshot: true,
          unitPriceOverride: true,
        },
      },
    },
  })

  if (!order) return

  const itemInputs = order.items.map((item) => ({
    quantity: item.quantity,
    unitPrice: item.unitPriceOverride
      ? Number(item.unitPriceOverride)
      : Number(item.unitPriceSnapshot),
  }))

  const totals = computeOrderTotals({
    items: itemInputs,
    deliveryFee: order.deliveryFee ? Number(order.deliveryFee) : 0,
    discountType: order.discountType,
    discountValue: order.discountValue ? Number(order.discountValue) : null,
    taxRate: order.taxRate ? Number(order.taxRate) : null,
    depositAmount: Number(order.depositAmount),
    depositPaid: order.depositPaid,
  })

  await tx.order.update({
    where: { id: orderId },
    data: {
      subtotal: totals.subtotal,
      deliveryFee: totals.deliveryFee,
      discountAmount: totals.discountAmount,
      taxAmount: totals.taxAmount,
      totalAmount: totals.totalAmount,
    },
  })
}

// ─── Repository ───────────────────────────────────────────────────

export const orderRepository = {
  // ── findMany ────────────────────────────────────────────────────

  async findMany(opts?: {
    search?: string
    status?: OrderStatus
    includeAll?: boolean
  }): Promise<OrderSummary[]> {
    const where: Prisma.OrderWhereInput = {}

    if (opts?.status) {
      where.status = opts.status
    }

    if (opts?.search) {
      const q = opts.search.trim()
      where.OR = [{ orderNumber: { contains: q } }, { customer: { name: { contains: q } } }]
    }

    const rows = await db.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        orderNumber: true,
        customerId: true,
        customer: { select: { name: true } },
        status: true,
        eventDate: true,
        dueDate: true,
        totalAmount: true,
        depositAmount: true,
        depositPaid: true,
        discountAmount: true,
        taxAmount: true,
        subtotal: true,
        deliveryFee: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: { items: true } },
      },
    })

    return rows.map((o) => {
      const total = o.totalAmount ? Number(o.totalAmount) : null
      const deposit = Number(o.depositAmount)
      const balanceDue =
        total !== null ? (o.depositPaid ? Math.max(0, total - deposit) : total) : null
      return {
        id: o.id,
        orderNumber: o.orderNumber,
        customerId: o.customerId,
        customerName: o.customer.name,
        status: o.status,
        eventDate: o.eventDate?.toISOString() ?? null,
        dueDate: o.dueDate?.toISOString() ?? null,
        totalAmount: total,
        depositAmount: deposit,
        depositPaid: o.depositPaid,
        balanceDue,
        itemCount: o._count.items,
        createdAt: o.createdAt.toISOString(),
        updatedAt: o.updatedAt.toISOString(),
      }
    })
  },

  // ── findById ────────────────────────────────────────────────────

  async findById(id: string): Promise<OrderDetail | null> {
    const o = await db.order.findUnique({
      where: { id },
      select: {
        id: true,
        orderNumber: true,
        customerId: true,
        customer: { select: { name: true, email: true, phone: true } },
        status: true,
        eventDate: true,
        dueDate: true,
        staffId: true,
        staff: { select: { name: true } },
        createdById: true,
        depositAmount: true,
        depositPaid: true,
        discountType: true,
        discountValue: true,
        subtotal: true,
        deliveryFee: true,
        discountAmount: true,
        taxRate: true,
        taxAmount: true,
        totalAmount: true,
        customerNotes: true,
        internalNotes: true,
        stockDeducted: true,
        createdAt: true,
        updatedAt: true,
        items: { select: ORDER_ITEM_SELECT, orderBy: [{ isAddon: "asc" }, { createdAt: "asc" }] },
        statusHistory: { select: ORDER_STATUS_HISTORY_SELECT, orderBy: { createdAt: "desc" } },
      },
    })

    if (!o) return null

    const total = o.totalAmount ? Number(o.totalAmount) : null
    const deposit = Number(o.depositAmount)
    const balanceDue =
      total !== null ? (o.depositPaid ? Math.max(0, total - deposit) : total) : null

    return {
      id: o.id,
      orderNumber: o.orderNumber,
      customerId: o.customerId,
      customerName: o.customer.name,
      customerEmail: o.customer.email,
      customerPhone: o.customer.phone,
      status: o.status,
      eventDate: o.eventDate?.toISOString() ?? null,
      dueDate: o.dueDate?.toISOString() ?? null,
      staffId: o.staffId,
      staffName: o.staff?.name ?? null,
      createdById: o.createdById,
      depositAmount: deposit,
      depositPaid: o.depositPaid,
      discountType: o.discountType,
      discountValue: o.discountValue ? Number(o.discountValue) : null,
      subtotal: o.subtotal ? Number(o.subtotal) : null,
      deliveryFee: o.deliveryFee ? Number(o.deliveryFee) : null,
      discountAmount: o.discountAmount ? Number(o.discountAmount) : null,
      taxRate: o.taxRate ? Number(o.taxRate) : null,
      taxAmount: o.taxAmount ? Number(o.taxAmount) : null,
      totalAmount: total,
      balanceDue,
      customerNotes: o.customerNotes,
      internalNotes: o.internalNotes,
      stockDeducted: o.stockDeducted,
      items: o.items.map(serializeItem),
      statusHistory: o.statusHistory.map(serializeHistory),
      createdAt: o.createdAt.toISOString(),
      updatedAt: o.updatedAt.toISOString(),
    }
  },

  // ── create ───────────────────────────────────────────────────────

  async create(data: OrderWriteData, createdById: string): Promise<OrderDetail> {
    const order = await db.$transaction(async (tx) => {
      const orderNumber = await generateOrderNumber(tx)

      const o = await tx.order.create({
        data: {
          orderNumber,
          customerId: data.customerId,
          status: data.status ?? "INQUIRY",
          eventDate: data.eventDate ? new Date(data.eventDate) : null,
          dueDate: data.dueDate ? new Date(data.dueDate) : null,
          staffId: data.staffId ?? null,
          createdById,
          depositAmount: data.depositAmount ?? 0,
          depositPaid: data.depositPaid ?? false,
          discountType: data.discountType ?? null,
          discountValue: data.discountValue ?? null,
          deliveryFee: data.deliveryFee ?? null,
          taxRate: data.taxRate ?? null,
          customerNotes: data.customerNotes ?? null,
          internalNotes: data.internalNotes ?? null,
        },
        select: { id: true },
      })

      // Create items with snapshots
      if (data.items.length > 0) {
        await tx.orderItem.createMany({
          data: data.items.map((item) => ({
            orderId: o.id,
            productVariantId: item.productVariantId ?? null,
            productNameSnapshot: item.productNameSnapshot,
            variantLabelSnapshot: item.variantLabelSnapshot ?? null,
            recipeNameSnapshot: item.recipeNameSnapshot ?? null,
            recipeMultiplierUsed: item.recipeMultiplierUsed ?? null,
            quantity: item.quantity,
            unitPriceSnapshot: item.unitPriceSnapshot,
            unitPriceOverride: item.unitPriceOverride ?? null,
            ingredientCostSnapshot: item.ingredientCostSnapshot ?? 0,
            laborCostSnapshot: item.laborCostSnapshot ?? 0,
            overheadCostSnapshot: item.overheadCostSnapshot ?? 0,
            totalCostSnapshot: item.totalCostSnapshot ?? 0,
            cakeMessage: item.cakeMessage ?? null,
            isAddon: item.isAddon ?? false,
            customDescription: item.customDescription ?? null,
            notes: item.notes ?? null,
          })),
        })
      }

      // Record initial status history
      await tx.orderStatusHistory.create({
        data: {
          orderId: o.id,
          fromStatus: null,
          toStatus: data.status ?? "INQUIRY",
          changedById: createdById,
          note: "Order created",
        },
      })

      // Compute and persist totals
      await persistTotals(tx, o.id)

      // Increment customer order count
      await tx.customer.update({
        where: { id: data.customerId },
        data: { totalOrders: { increment: 1 } },
      })

      return o
    })

    return (await orderRepository.findById(order.id))!
  },

  // ── update ───────────────────────────────────────────────────────

  async update(
    id: string,
    data: Omit<OrderWriteData, "customerId"> & { customerId?: string },
    updatedById: string
  ): Promise<OrderDetail> {
    await db.$transaction(async (tx) => {
      // Update order header
      await tx.order.update({
        where: { id },
        data: {
          ...(data.customerId !== undefined ? { customerId: data.customerId } : {}),
          ...(data.status !== undefined ? { status: data.status } : {}),
          eventDate:
            data.eventDate !== undefined
              ? data.eventDate
                ? new Date(data.eventDate)
                : null
              : undefined,
          dueDate:
            data.dueDate !== undefined ? (data.dueDate ? new Date(data.dueDate) : null) : undefined,
          staffId: data.staffId !== undefined ? data.staffId : undefined,
          depositAmount: data.depositAmount !== undefined ? data.depositAmount : undefined,
          depositPaid: data.depositPaid !== undefined ? data.depositPaid : undefined,
          discountType: data.discountType !== undefined ? data.discountType : undefined,
          discountValue: data.discountValue !== undefined ? data.discountValue : undefined,
          deliveryFee: data.deliveryFee !== undefined ? data.deliveryFee : undefined,
          taxRate: data.taxRate !== undefined ? data.taxRate : undefined,
          customerNotes: data.customerNotes !== undefined ? data.customerNotes : undefined,
          internalNotes: data.internalNotes !== undefined ? data.internalNotes : undefined,
        },
      })

      // Replace all items
      await tx.orderItem.deleteMany({ where: { orderId: id } })

      if (data.items.length > 0) {
        await tx.orderItem.createMany({
          data: data.items.map((item) => ({
            orderId: id,
            productVariantId: item.productVariantId ?? null,
            productNameSnapshot: item.productNameSnapshot,
            variantLabelSnapshot: item.variantLabelSnapshot ?? null,
            recipeNameSnapshot: item.recipeNameSnapshot ?? null,
            recipeMultiplierUsed: item.recipeMultiplierUsed ?? null,
            quantity: item.quantity,
            unitPriceSnapshot: item.unitPriceSnapshot,
            unitPriceOverride: item.unitPriceOverride ?? null,
            ingredientCostSnapshot: item.ingredientCostSnapshot ?? 0,
            laborCostSnapshot: item.laborCostSnapshot ?? 0,
            overheadCostSnapshot: item.overheadCostSnapshot ?? 0,
            totalCostSnapshot: item.totalCostSnapshot ?? 0,
            cakeMessage: item.cakeMessage ?? null,
            isAddon: item.isAddon ?? false,
            customDescription: item.customDescription ?? null,
            notes: item.notes ?? null,
          })),
        })
      }

      await persistTotals(tx, id)
    })

    return (await orderRepository.findById(id))!
  },

  // ── updateStatus ─────────────────────────────────────────────────

  async updateStatus(
    id: string,
    toStatus: OrderStatus,
    changedById: string,
    note?: string | null
  ): Promise<OrderDetail> {
    await db.$transaction(async (tx) => {
      const current = await tx.order.findUnique({
        where: { id },
        select: { status: true },
      })

      await tx.order.update({
        where: { id },
        data: { status: toStatus },
      })

      await tx.orderStatusHistory.create({
        data: {
          orderId: id,
          fromStatus: current?.status ?? null,
          toStatus,
          changedById,
          note: note ?? null,
        },
      })

      // Update customer lifetime value when completing
      if (toStatus === "COMPLETED") {
        const o = await tx.order.findUnique({
          where: { id },
          select: { customerId: true, totalAmount: true },
        })
        if (o?.totalAmount) {
          await tx.customer.update({
            where: { id: o.customerId },
            data: { lifetimeValue: { increment: Number(o.totalAmount) } },
          })
        }
      }
    })

    return (await orderRepository.findById(id))!
  },

  // ── getStaffOptions ───────────────────────────────────────────────

  async getStaffOptions(): Promise<StaffOption[]> {
    const users = await db.user.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    })
    return users
  },

  // ── getProductVariantOptions ──────────────────────────────────────

  async getProductVariantOptions(): Promise<ProductVariantOption[]> {
    const variants = await db.productVariant.findMany({
      where: {
        isActive: true,
        product: { isActive: true, isArchived: false },
      },
      orderBy: [{ product: { name: "asc" } }, { label: "asc" }],
      select: {
        id: true,
        label: true,
        flavor: true,
        size: true,
        sku: true,
        manualPrice: true,
        markupPct: true,
        targetMarginPct: true,
        pricingMode: true,
        recipeMultiplier: true,
        product: { select: { name: true } },
        recipe: {
          select: {
            estimatedLaborMinutes: true,
            decorationCost: true,
            packagingCost: true,
            utilitiesCost: true,
            overheadCost: true,
            ingredients: {
              select: {
                quantity: true,
                ingredient: { select: { costPerUnit: true } },
              },
            },
          },
        },
      },
    })

    return variants.map((v) => {
      // Compute ingredient cost
      let ingredientCost = 0
      let laborCost = 0
      let overheadCost = 0

      if (v.recipe) {
        const multiplier = Number(v.recipeMultiplier)
        ingredientCost = v.recipe.ingredients.reduce((sum, ri) => {
          return sum + Number(ri.quantity) * Number(ri.ingredient.costPerUnit) * multiplier
        }, 0)

        laborCost = 0 // Would need hourlyLaborRate from settings — snapshot is passed at order time
        overheadCost =
          (Number(v.recipe.decorationCost ?? 0) +
            Number(v.recipe.packagingCost ?? 0) +
            Number(v.recipe.utilitiesCost ?? 0) +
            Number(v.recipe.overheadCost ?? 0)) *
          multiplier
      }

      const totalCost = ingredientCost + laborCost + overheadCost

      let basePrice: number | null = null
      if (v.pricingMode === "MANUAL" && v.manualPrice) {
        basePrice = Number(v.manualPrice)
      } else if (v.pricingMode === "MARKUP" && v.markupPct) {
        basePrice = totalCost * (1 + Number(v.markupPct) / 100)
      } else if (v.pricingMode === "MARGIN" && v.targetMarginPct) {
        const margin = Number(v.targetMarginPct) / 100
        basePrice = margin < 1 ? totalCost / (1 - margin) : null
      }

      return {
        id: v.id,
        productName: v.product.name,
        variantLabel: v.label,
        sku: v.sku,
        flavor: v.flavor,
        size: v.size,
        basePrice: basePrice !== null ? Math.round(basePrice * 100) / 100 : null,
        ingredientCost: Math.round(ingredientCost * 100) / 100,
        laborCost: Math.round(laborCost * 100) / 100,
        overheadCost: Math.round(overheadCost * 100) / 100,
        totalCost: Math.round(totalCost * 100) / 100,
      }
    })
  },
}
