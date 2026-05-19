import type { Metadata } from "next"
import { ShoppingCart, PoundSterling, Truck, AlertTriangle, ReceiptText } from "lucide-react"
import { requireAuth } from "@/lib/auth/session"
import { can } from "@/lib/permissions/can"
import { formatCurrency } from "@/lib/utils/currency"
import { PageHeader } from "@/components/shared/PageHeader"
import { KpiCard } from "@/features/dashboard/components/KpiCard"
import { SalesChart } from "@/features/dashboard/components/SalesChart"
import { ProfitChart } from "@/features/dashboard/components/ProfitChart"
import { RecentOrdersTable } from "@/features/dashboard/components/RecentOrdersTable"
import { LowStockCard } from "@/features/dashboard/components/LowStockCard"
import { UpcomingDeliveriesCard } from "@/features/dashboard/components/UpcomingDeliveriesCard"
import {
  getDashboardKpis,
  getMonthlyChartData,
  getRecentOrders,
  getUpcomingDeliveries,
  getDashboardLowStock,
} from "@/features/dashboard/queries/dashboard.queries"

export const metadata: Metadata = { title: "Overview" }

function getGreeting(name: string): string {
  const hour = new Date().getHours()
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"
  return `${greeting}, ${name}`
}

export default async function OverviewPage() {
  const user = await requireAuth()

  const showCostData = can(user, "read", "pricing")
  const firstName = user.name?.split(" ")[0] ?? "there"

  // Parallel data fetching
  const [kpis, chartData, recentOrders, deliveries, lowStock] = await Promise.all([
    getDashboardKpis(),
    getMonthlyChartData(),
    getRecentOrders(8),
    getUpcomingDeliveries(14),
    getDashboardLowStock(),
  ])

  return (
    <div className="space-y-6">
      {/* ── Page header ─────────────────────────────────────────── */}
      <PageHeader
        title={getGreeting(firstName)}
        description="Here's what's happening at the bakery today."
      />

      {/* ── KPI cards ───────────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Revenue This Month"
          value={formatCurrency(kpis.revenueThisMonth)}
          icon={PoundSterling}
          variant="success"
          trend={
            kpis.revenueChangePercent !== null
              ? { value: kpis.revenueChangePercent, label: "vs last month" }
              : null
          }
        />

        <KpiCard
          title="Active Orders"
          value={kpis.activeOrdersCount.toString()}
          subtitle="Confirmed → ready"
          icon={ShoppingCart}
          variant="default"
        />

        <KpiCard
          title="Upcoming Deliveries"
          value={kpis.upcomingDeliveriesCount.toString()}
          subtitle="Next 7 days"
          icon={Truck}
          variant={kpis.upcomingDeliveriesCount > 0 ? "warning" : "default"}
        />

        {showCostData ? (
          <KpiCard
            title="Pending Invoice Balance"
            value={formatCurrency(kpis.pendingInvoiceBalance)}
            subtitle="Outstanding invoices"
            icon={ReceiptText}
            variant={kpis.pendingInvoiceBalance > 0 ? "warning" : "success"}
          />
        ) : (
          <KpiCard
            title="Low Stock Alerts"
            value={kpis.lowStockCount.toString()}
            subtitle="Ingredients to reorder"
            icon={AlertTriangle}
            variant={kpis.lowStockCount > 0 ? "danger" : "success"}
          />
        )}
      </div>

      {/* ── Charts ──────────────────────────────────────────────── */}
      {showCostData ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <SalesChart data={chartData} />
          <ProfitChart data={chartData} />
        </div>
      ) : (
        <SalesChart data={chartData} />
      )}

      {/* ── Recent orders + upcoming deliveries ─────────────────── */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RecentOrdersTable orders={recentOrders} />
        </div>
        <UpcomingDeliveriesCard deliveries={deliveries} />
      </div>

      {/* ── Low stock ───────────────────────────────────────────── */}
      {lowStock.length > 0 && <LowStockCard items={lowStock} />}
    </div>
  )
}
