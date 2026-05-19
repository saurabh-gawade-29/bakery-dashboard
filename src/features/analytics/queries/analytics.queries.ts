/**
 * analytics.queries.ts — Aggregation queries for the Reports & Analytics dashboard.
 *
 * All queries accept a date range and return serialized (Decimal→number) data.
 * Monthly aggregation is done in JavaScript for database portability.
 */

import { db } from "@/server/db"
import { format, subMonths } from "date-fns"
import { type DateRange } from "@/lib/utils/dates"

// Re-export so consumers don't need two imports
export type { DateRange }

export type KpiSummary = {
  totalRevenue: number
  totalOrders: number
  totalExpenses: number
  grossProfit: number
  avgOrderValue: number
  paidInvoices: number
}

export type MonthlyDataPoint = {
  month: string // "Jan 2025"
  revenue: number
  expenses: number
  profit: number
}

export type BestSeller = {
  name: string
  quantity: number
  revenue: number
  avgUnitPrice: number
}

export type OrderStatusBreakdown = {
  status: string
  count: number
}

export type ExpenseByCategory = {
  category: string
  amount: number
}

export type DeliveryReportRow = {
  month: string
  deliveries: number
  revenue: number
  internalCost: number
  profit: number
}

export type RepeatCustomer = {
  customerId: string
  customerName: string
  orderCount: number
  totalSpend: number
  lastOrderDate: string
}

export type IngredientUsageRow = {
  ingredientId: string
  name: string
  unit: string
  usedQuantity: number
  currentStock: number
  lowStockThreshold: number
  isLow: boolean
}

export type LowStockItem = {
  id: string
  name: string
  unit: string
  currentStock: number
  lowStockThreshold: number
  deficit: number
}

// ─── Date preset → DateRange ──────────────────────────────────────

/**
 * Convert a URL preset string (e.g. "30d", "6m", "ytd") to a
 * concrete `{ from, to }` date range for database queries.
 *
 * Presets that aren't recognised fall back to the last 12 months.
 */
export function presetToRange(preset: string): DateRange {
  const now = new Date()
  switch (preset) {
    case "7d":
      return { from: new Date(now.getTime() - 7 * 86_400_000), to: now }
    case "30d":
      return { from: subMonths(now, 1), to: now }
    case "90d":
      return { from: subMonths(now, 3), to: now }
    case "6m":
      return { from: subMonths(now, 6), to: now }
    case "ytd":
      return { from: new Date(now.getFullYear(), 0, 1), to: now }
    case "1y":
    default:
      return { from: subMonths(now, 12), to: now }
  }
}

// ─── KPI Summary ─────────────────────────────────────────────────

export async function getKpiSummary(range: DateRange): Promise<KpiSummary> {
  const [orders, expenses, invoices] = await Promise.all([
    db.order.findMany({
      where: {
        createdAt: { gte: range.from, lte: range.to },
        status: { notIn: ["CANCELLED", "INQUIRY"] },
      },
      select: { totalAmount: true, status: true },
    }),
    db.expense.findMany({
      where: { expenseDate: { gte: range.from, lte: range.to } },
      select: { amount: true },
    }),
    db.invoice.findMany({
      where: {
        issuedAt: { gte: range.from, lte: range.to },
        status: "PAID",
      },
      select: { totalAmount: true },
    }),
  ])

  const totalRevenue = orders.reduce((s, o) => s + Number(o.totalAmount ?? 0), 0)
  const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount), 0)
  const grossProfit = totalRevenue - totalExpenses
  const totalOrders = orders.length
  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0
  const paidInvoices = invoices.length

  return { totalRevenue, totalOrders, totalExpenses, grossProfit, avgOrderValue, paidInvoices }
}

// ─── Monthly Revenue / Expenses / Profit ─────────────────────────

export async function getMonthlyData(range: DateRange): Promise<MonthlyDataPoint[]> {
  const [orders, expenses] = await Promise.all([
    db.order.findMany({
      where: {
        createdAt: { gte: range.from, lte: range.to },
        status: { notIn: ["CANCELLED", "INQUIRY"] },
      },
      select: { createdAt: true, totalAmount: true },
    }),
    db.expense.findMany({
      where: { expenseDate: { gte: range.from, lte: range.to } },
      select: { expenseDate: true, amount: true },
    }),
  ])

  // Group by "MMM yyyy"
  const revenueByMonth: Record<string, number> = {}
  for (const o of orders) {
    const key = format(o.createdAt, "MMM yyyy")
    revenueByMonth[key] = (revenueByMonth[key] ?? 0) + Number(o.totalAmount ?? 0)
  }

  const expensesByMonth: Record<string, number> = {}
  for (const e of expenses) {
    const key = format(e.expenseDate, "MMM yyyy")
    expensesByMonth[key] = (expensesByMonth[key] ?? 0) + Number(e.amount)
  }

  // Build sorted month list spanning the range
  const monthSet = new Set([...Object.keys(revenueByMonth), ...Object.keys(expensesByMonth)])
  const allMonths = Array.from(monthSet).sort(
    (a, b) => new Date(a).getTime() - new Date(b).getTime()
  )

  return allMonths.map((month) => {
    const revenue = revenueByMonth[month] ?? 0
    const expenses = expensesByMonth[month] ?? 0
    return { month, revenue, expenses, profit: revenue - expenses }
  })
}

// ─── Best Sellers ─────────────────────────────────────────────────

export async function getBestSellers(range: DateRange): Promise<BestSeller[]> {
  const items = await db.orderItem.findMany({
    where: {
      isAddon: false,
      order: {
        createdAt: { gte: range.from, lte: range.to },
        status: { notIn: ["CANCELLED", "INQUIRY"] },
      },
    },
    select: {
      productNameSnapshot: true,
      quantity: true,
      unitPriceSnapshot: true,
      unitPriceOverride: true,
    },
  })

  const map: Record<string, { quantity: number; revenue: number; prices: number[] }> = {}
  for (const item of items) {
    const name = item.productNameSnapshot
    const unitPrice = Number(item.unitPriceOverride ?? item.unitPriceSnapshot)
    const lineTotal = unitPrice * item.quantity
    if (!map[name]) map[name] = { quantity: 0, revenue: 0, prices: [] }
    map[name].quantity += item.quantity
    map[name].revenue += lineTotal
    map[name].prices.push(unitPrice)
  }

  return Object.entries(map)
    .map(([name, data]) => ({
      name,
      quantity: data.quantity,
      revenue: data.revenue,
      avgUnitPrice: data.prices.reduce((s, p) => s + p, 0) / data.prices.length,
    }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 10)
}

// ─── Order Status Breakdown ───────────────────────────────────────

export async function getOrderStatusBreakdown(range: DateRange): Promise<OrderStatusBreakdown[]> {
  const counts = await db.order.groupBy({
    by: ["status"],
    where: { createdAt: { gte: range.from, lte: range.to } },
    _count: { status: true },
  })

  return counts.map((c) => ({ status: c.status, count: c._count.status }))
}

// ─── Expenses by Category ─────────────────────────────────────────

export async function getExpensesByCategory(range: DateRange): Promise<ExpenseByCategory[]> {
  const grouped = await db.expense.groupBy({
    by: ["category"],
    where: { expenseDate: { gte: range.from, lte: range.to } },
    _sum: { amount: true },
  })

  return grouped
    .map((g) => ({ category: g.category, amount: Number(g._sum.amount ?? 0) }))
    .sort((a, b) => b.amount - a.amount)
}

// ─── Delivery Report ──────────────────────────────────────────────

export async function getDeliveryReport(range: DateRange): Promise<DeliveryReportRow[]> {
  const deliveries = await db.delivery.findMany({
    where: {
      scheduledAt: { gte: range.from, lte: range.to, not: null },
      status: "DELIVERED",
    },
    select: {
      scheduledAt: true,
      deliveryFee: true,
      internalCost: true,
    },
  })

  const byMonth: Record<string, { deliveries: number; revenue: number; internalCost: number }> = {}
  for (const d of deliveries) {
    const key = format(d.scheduledAt!, "MMM yyyy")
    if (!byMonth[key]) byMonth[key] = { deliveries: 0, revenue: 0, internalCost: 0 }
    byMonth[key].deliveries += 1
    byMonth[key].revenue += Number(d.deliveryFee ?? 0)
    byMonth[key].internalCost += Number(d.internalCost ?? 0)
  }

  return Object.entries(byMonth)
    .sort(([a], [b]) => new Date(a).getTime() - new Date(b).getTime())
    .map(([month, data]) => ({
      month,
      deliveries: data.deliveries,
      revenue: data.revenue,
      internalCost: data.internalCost,
      profit: data.revenue - data.internalCost,
    }))
}

// ─── Repeat Customers ─────────────────────────────────────────────

export async function getRepeatCustomers(range: DateRange): Promise<RepeatCustomer[]> {
  const orders = await db.order.findMany({
    where: {
      createdAt: { gte: range.from, lte: range.to },
      status: { notIn: ["CANCELLED"] },
    },
    select: {
      customerId: true,
      totalAmount: true,
      createdAt: true,
      customer: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
  })

  const map: Record<
    string,
    { name: string; orderCount: number; totalSpend: number; lastOrderDate: Date }
  > = {}
  for (const o of orders) {
    const cid = o.customerId
    if (!map[cid]) {
      map[cid] = {
        name: o.customer.name,
        orderCount: 0,
        totalSpend: 0,
        lastOrderDate: o.createdAt,
      }
    }
    map[cid].orderCount += 1
    map[cid].totalSpend += Number(o.totalAmount ?? 0)
    if (o.createdAt > map[cid].lastOrderDate) map[cid].lastOrderDate = o.createdAt
  }

  return Object.entries(map)
    .filter(([, d]) => d.orderCount >= 2)
    .map(([customerId, data]) => ({
      customerId,
      customerName: data.name,
      orderCount: data.orderCount,
      totalSpend: data.totalSpend,
      lastOrderDate: data.lastOrderDate.toISOString(),
    }))
    .sort((a, b) => b.orderCount - a.orderCount)
    .slice(0, 20)
}

// ─── Low Stock Report ────────────────────────────────────────────

export async function getLowStockItems(): Promise<LowStockItem[]> {
  const ingredients = await db.ingredient.findMany({
    where: { isActive: true },
    select: { id: true, name: true, unit: true, currentStock: true, lowStockThreshold: true },
  })

  return ingredients
    .filter((i) => Number(i.currentStock) <= Number(i.lowStockThreshold))
    .map((i) => ({
      id: i.id,
      name: i.name,
      unit: i.unit,
      currentStock: Number(i.currentStock),
      lowStockThreshold: Number(i.lowStockThreshold),
      deficit: Number(i.lowStockThreshold) - Number(i.currentStock),
    }))
    .sort((a, b) => b.deficit - a.deficit)
}
