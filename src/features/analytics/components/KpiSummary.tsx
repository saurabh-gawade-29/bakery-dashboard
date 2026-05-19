import { TrendingUp, ShoppingBag, Receipt, DollarSign } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { formatCurrency } from "@/lib/utils/currency"
import type { KpiSummary as KpiData } from "@/features/analytics/queries/analytics.queries"

interface KpiSummaryProps {
  data: KpiData
}

export function KpiSummary({ data }: KpiSummaryProps) {
  const kpis = [
    {
      label: "Total Revenue",
      value: formatCurrency(data.totalRevenue),
      sub: `${data.totalOrders} orders`,
      icon: TrendingUp,
      color: "text-emerald-600",
    },
    {
      label: "Gross Profit",
      value: formatCurrency(data.grossProfit),
      sub:
        data.totalRevenue > 0
          ? `${Math.round((data.grossProfit / data.totalRevenue) * 100)}% margin`
          : "—",
      icon: DollarSign,
      color: data.grossProfit >= 0 ? "text-emerald-600" : "text-destructive",
    },
    {
      label: "Total Expenses",
      value: formatCurrency(data.totalExpenses),
      sub: "All categories",
      icon: Receipt,
      color: "text-amber-600",
    },
    {
      label: "Avg Order Value",
      value: formatCurrency(data.avgOrderValue),
      sub: `${data.paidInvoices} invoices paid`,
      icon: ShoppingBag,
      color: "text-blue-600",
    },
  ]

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {kpis.map((kpi) => (
        <Card key={kpi.label}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">{kpi.label}</CardTitle>
            <kpi.icon className={`h-4 w-4 ${kpi.color}`} />
          </CardHeader>
          <CardContent>
            <p className={`text-2xl font-bold ${kpi.color}`}>{kpi.value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{kpi.sub}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
