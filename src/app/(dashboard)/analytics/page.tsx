import type { Metadata } from "next"
import { Suspense } from "react"
import { requireAuth } from "@/lib/auth/session"
import { can } from "@/lib/permissions/can"
import { redirect } from "next/navigation"
import {
  getKpiSummary,
  getMonthlyData,
  getBestSellers,
  getOrderStatusBreakdown,
  getExpensesByCategory,
  getDeliveryReport,
  getRepeatCustomers,
  getLowStockItems,
  presetToRange,
} from "@/features/analytics/queries/analytics.queries"
import { KpiSummary } from "@/features/analytics/components/KpiSummary"
import { RevenueChart } from "@/features/analytics/components/RevenueChart"
import { ExpensesChart } from "@/features/analytics/components/ExpensesChart"
import { OrderStatusChart } from "@/features/analytics/components/OrderStatusChart"
import { BestSellersTable } from "@/features/analytics/components/BestSellersTable"
import { TopCustomersTable } from "@/features/analytics/components/TopCustomersTable"
import { DeliveryReport } from "@/features/analytics/components/DeliveryReport"
import { LowStockReport } from "@/features/analytics/components/LowStockReport"
import { DateRangeFilter } from "@/features/analytics/components/DateRangeFilter"

export const metadata: Metadata = { title: "Analytics" }

interface PageProps {
  searchParams: Promise<{ preset?: string }>
}

export default async function AnalyticsPage({ searchParams }: PageProps) {
  const user = await requireAuth()
  if (!can(user, "read", "analytics")) redirect("/")

  const { preset = "1y" } = await searchParams
  const range = presetToRange(preset)

  const [
    kpi,
    monthly,
    bestSellers,
    orderStatus,
    expensesCat,
    deliveryData,
    repeatCustomers,
    lowStock,
  ] = await Promise.all([
    getKpiSummary(range),
    getMonthlyData(range),
    getBestSellers(range),
    getOrderStatusBreakdown(range),
    getExpensesByCategory(range),
    getDeliveryReport(range),
    getRepeatCustomers(range),
    getLowStockItems(),
  ])

  return (
    <div className="space-y-8">
      {/* ── Header ────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Analytics</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">Business performance overview</p>
        </div>
        <Suspense>
          <DateRangeFilter activePreset={preset} />
        </Suspense>
      </div>

      {/* ── KPIs ──────────────────────────────────────────────────── */}
      <KpiSummary data={kpi} />

      {/* ── Revenue chart ─────────────────────────────────────────── */}
      <RevenueChart data={monthly} />

      {/* ── Order status + Expenses ───────────────────────────────── */}
      <div className="grid gap-6 lg:grid-cols-2">
        <OrderStatusChart data={orderStatus} />
        <ExpensesChart data={expensesCat} />
      </div>

      {/* ── Best sellers + Repeat customers ───────────────────────── */}
      <div className="grid gap-6 lg:grid-cols-2">
        <BestSellersTable data={bestSellers} />
        <TopCustomersTable data={repeatCustomers} />
      </div>

      {/* ── Delivery P&L ──────────────────────────────────────────── */}
      <DeliveryReport data={deliveryData} />

      {/* ── Low stock ─────────────────────────────────────────────── */}
      <LowStockReport data={lowStock} />
    </div>
  )
}
