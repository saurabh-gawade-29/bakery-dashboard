/**
 * dashboard.queries.ts — Server-side data fetching for the overview dashboard
 *
 * All functions run inside React Server Components. They are NOT server actions.
 * Every returned value is serialized (Decimal → number, Date → ISO string).
 */

import { db } from "@/server/db"
import { OrderStatus, DeliveryStatus } from "@prisma/client"
import { startOfMonth, endOfMonth, subMonths, addDays, format, startOfDay } from "date-fns"

// ─── Status groupings ─────────────────────────────────────────────

const ACTIVE_STATUSES = [OrderStatus.CONFIRMED, OrderStatus.IN_PROGRESS, OrderStatus.READY] as const

const REVENUE_STATUSES = [
  OrderStatus.CONFIRMED,
  OrderStatus.IN_PROGRESS,
  OrderStatus.READY,
  OrderStatus.OUT_FOR_DELIVERY,
  OrderStatus.DELIVERED,
] as const

// ─────────────────────────────────────────────────────────────────
// KPI data
// ─────────────────────────────────────────────────────────────────

export type DashboardKpis = {
  revenueThisMonth: number
  revenuePrevMonth: number
  revenueChangePercent: number | null
  activeOrdersCount: number
  upcomingDeliveriesCount: number
  lowStockCount: number
  pendingInvoiceBalance: number
}

export async function getDashboardKpis(): Promise<DashboardKpis> {
  const now = new Date()
  const thisMonthStart = startOfMonth(now)
  const prevMonthStart = startOfMonth(subMonths(now, 1))
  const prevMonthEnd = endOfMonth(subMonths(now, 1))
  const sevenDaysOut = addDays(startOfDay(now), 7)

  const [
    thisMonthAgg,
    prevMonthAgg,
    activeOrdersCount,
    upcomingDeliveries,
    lowStockIngredients,
    pendingInvoiceAgg,
  ] = await Promise.all([
    // Revenue this calendar month (all non-draft/cancelled orders)
    db.order.aggregate({
      where: {
        status: { in: [...REVENUE_STATUSES] },
        createdAt: { gte: thisMonthStart },
      },
      _sum: { totalAmount: true },
    }),

    // Revenue previous calendar month
    db.order.aggregate({
      where: {
        status: { in: [...REVENUE_STATUSES] },
        createdAt: { gte: prevMonthStart, lte: prevMonthEnd },
      },
      _sum: { totalAmount: true },
    }),

    // Active orders (in the pipeline)
    db.order.count({ where: { status: { in: [...ACTIVE_STATUSES] } } }),

    // Upcoming deliveries in the next 7 days
    db.delivery.count({
      where: {
        scheduledAt: { gte: startOfDay(now), lte: sevenDaysOut },
        status: { in: [DeliveryStatus.SCHEDULED, DeliveryStatus.PREPARING] },
      },
    }),

    // Low-stock ingredients (field-to-field comparison — filter in JS)
    db.ingredient.findMany({
      where: { isActive: true, lowStockThreshold: { gt: 0 } },
      select: { currentStock: true, lowStockThreshold: true },
    }),

    // Sum of outstanding invoice balances
    db.invoice.aggregate({
      where: {
        status: { in: ["ISSUED", "PARTIALLY_PAID", "OVERDUE"] },
        balanceDue: { gt: 0 },
      },
      _sum: { balanceDue: true },
    }),
  ])

  const revenueThisMonth = Number(thisMonthAgg._sum.totalAmount ?? 0)
  const revenuePrevMonth = Number(prevMonthAgg._sum.totalAmount ?? 0)
  const revenueChangePercent =
    revenuePrevMonth === 0
      ? null
      : Math.round(((revenueThisMonth - revenuePrevMonth) / revenuePrevMonth) * 100)

  const lowStockCount = lowStockIngredients.filter(
    (i) => Number(i.currentStock) <= Number(i.lowStockThreshold)
  ).length

  return {
    revenueThisMonth,
    revenuePrevMonth,
    revenueChangePercent,
    activeOrdersCount,
    upcomingDeliveriesCount: upcomingDeliveries,
    lowStockCount,
    pendingInvoiceBalance: Number(pendingInvoiceAgg._sum.balanceDue ?? 0),
  }
}

// ─────────────────────────────────────────────────────────────────
// Monthly chart data (last 6 months)
// ─────────────────────────────────────────────────────────────────

export type MonthlyDataPoint = {
  month: string // "Jan"
  fullMonth: string // "Jan 2025"
  revenue: number
  cost: number
  profit: number
  orders: number
}

export async function getMonthlyChartData(): Promise<MonthlyDataPoint[]> {
  const now = new Date()

  // Build the 6 month buckets
  const buckets = Array.from({ length: 6 }, (_, i) => {
    const date = subMonths(now, 5 - i)
    return {
      start: startOfMonth(date),
      end: endOfMonth(date),
      month: format(date, "MMM"),
      fullMonth: format(date, "MMM yyyy"),
    }
  })

  const sixMonthsAgo = buckets[0].start

  // Single query for all orders + items in range
  const orders = await db.order.findMany({
    where: {
      status: { in: [...REVENUE_STATUSES] },
      createdAt: { gte: sixMonthsAgo },
    },
    select: {
      totalAmount: true,
      createdAt: true,
      items: {
        select: {
          quantity: true,
          ingredientCostSnapshot: true,
          laborCostSnapshot: true,
          overheadCostSnapshot: true,
        },
      },
    },
  })

  return buckets.map(({ start, end, month, fullMonth }) => {
    const monthOrders = orders.filter((o) => o.createdAt >= start && o.createdAt <= end)

    const revenue = monthOrders.reduce((sum, o) => sum + Number(o.totalAmount ?? 0), 0)

    const cost = monthOrders.reduce((sum, o) => {
      const itemCost = o.items.reduce(
        (s, item) =>
          s +
          item.quantity *
            (Number(item.ingredientCostSnapshot) +
              Number(item.laborCostSnapshot) +
              Number(item.overheadCostSnapshot)),
        0
      )
      return sum + itemCost
    }, 0)

    return {
      month,
      fullMonth,
      revenue: Math.round(revenue * 100) / 100,
      cost: Math.round(cost * 100) / 100,
      profit: Math.round((revenue - cost) * 100) / 100,
      orders: monthOrders.length,
    }
  })
}

// ─────────────────────────────────────────────────────────────────
// Recent orders
// ─────────────────────────────────────────────────────────────────

export type RecentOrderRow = {
  id: string
  orderNumber: string
  customerName: string
  status: OrderStatus
  totalAmount: number | null
  eventDate: string | null
  itemCount: number
  createdAt: string
}

export async function getRecentOrders(limit = 8): Promise<RecentOrderRow[]> {
  const rows = await db.order.findMany({
    where: {},
    orderBy: { createdAt: "desc" },
    take: limit,
    select: {
      id: true,
      orderNumber: true,
      status: true,
      totalAmount: true,
      eventDate: true,
      createdAt: true,
      customer: { select: { name: true } },
      _count: { select: { items: true } },
    },
  })

  return rows.map((r) => ({
    id: r.id,
    orderNumber: r.orderNumber,
    customerName: r.customer.name,
    status: r.status,
    totalAmount: r.totalAmount ? Number(r.totalAmount) : null,
    eventDate: r.eventDate ? r.eventDate.toISOString() : null,
    itemCount: r._count.items,
    createdAt: r.createdAt.toISOString(),
  }))
}

// ─────────────────────────────────────────────────────────────────
// Upcoming deliveries
// ─────────────────────────────────────────────────────────────────

export type UpcomingDeliveryRow = {
  id: string
  orderId: string
  orderNumber: string
  customerName: string
  addressLine: string | null
  scheduledAt: string
  status: DeliveryStatus
  deliveryFee: number
  type: "DELIVERY" | "PICKUP"
}

export async function getUpcomingDeliveries(days = 14): Promise<UpcomingDeliveryRow[]> {
  const now = startOfDay(new Date())
  const cutoff = addDays(now, days)

  const rows = await db.delivery.findMany({
    where: {
      scheduledAt: { gte: now, lte: cutoff },
      status: {
        in: [DeliveryStatus.SCHEDULED, DeliveryStatus.PREPARING, DeliveryStatus.DISPATCHED],
      },
    },
    orderBy: { scheduledAt: "asc" },
    take: 10,
    select: {
      id: true,
      status: true,
      type: true,
      deliveryFee: true,
      scheduledAt: true,
      addressSnapshot: true,
      order: {
        select: {
          id: true,
          orderNumber: true,
          customer: { select: { name: true } },
        },
      },
    },
  })

  return rows.map((r) => {
    const snapshot = r.addressSnapshot as Record<string, string> | null
    const addressLine = snapshot
      ? [snapshot.line1, snapshot.city, snapshot.postcode].filter(Boolean).join(", ")
      : null

    return {
      id: r.id,
      orderId: r.order.id,
      orderNumber: r.order.orderNumber,
      customerName: r.order.customer.name,
      addressLine,
      scheduledAt: r.scheduledAt!.toISOString(),
      status: r.status,
      deliveryFee: Number(r.deliveryFee),
      type: r.type,
    }
  })
}

// ─────────────────────────────────────────────────────────────────
// Low stock ingredients (re-export from inventory for dashboard use)
// ─────────────────────────────────────────────────────────────────

export type LowStockRow = {
  id: string
  name: string
  currentStock: number
  lowStockThreshold: number
  unit: string
  category: string | null
}

export async function getDashboardLowStock(): Promise<LowStockRow[]> {
  const rows = await db.ingredient.findMany({
    where: { isActive: true, lowStockThreshold: { gt: 0 } },
    select: {
      id: true,
      name: true,
      currentStock: true,
      lowStockThreshold: true,
      unit: true,
      category: true,
    },
    orderBy: { name: "asc" },
  })

  return rows
    .filter((r) => Number(r.currentStock) <= Number(r.lowStockThreshold))
    .map((r) => ({
      id: r.id,
      name: r.name,
      currentStock: Number(r.currentStock),
      lowStockThreshold: Number(r.lowStockThreshold),
      unit: r.unit,
      category: r.category,
    }))
}
