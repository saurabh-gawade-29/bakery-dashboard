"use client"

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  type TooltipProps,
} from "recharts"
import { useTheme } from "next-themes"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { formatCurrency } from "@/lib/utils/currency"
import type { MonthlyDataPoint } from "@/features/dashboard/queries/dashboard.queries"

// ── Custom tooltip ────────────────────────────────────────────────

function ChartTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null

  const revenue = payload.find((p) => p.dataKey === "revenue")?.value ?? 0
  const orders = payload.find((p) => p.dataKey === "orders")?.value ?? 0

  return (
    <div className="rounded-lg border bg-card px-3 py-2 shadow-lg">
      <p className="mb-1 text-xs font-medium text-muted-foreground">{label}</p>
      <p className="text-sm font-semibold">{formatCurrency(revenue)}</p>
      <p className="text-xs text-muted-foreground">
        {orders} order{orders !== 1 ? "s" : ""}
      </p>
    </div>
  )
}

// ── Component ─────────────────────────────────────────────────────

interface SalesChartProps {
  data: MonthlyDataPoint[]
}

export function SalesChart({ data }: SalesChartProps) {
  const { resolvedTheme } = useTheme()
  const isDark = resolvedTheme === "dark"

  const gridColor = isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)"
  const axisColor = isDark ? "#6b7280" : "#9ca3af"
  const areaColor = "#f59e0b" // amber — readable in both modes

  const totalRevenue = data.reduce((s, d) => s + d.revenue, 0)
  const maxRevenue = Math.max(...data.map((d) => d.revenue), 1)

  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-base font-semibold">Monthly Revenue</CardTitle>
            <CardDescription>Last 6 months · confirmed &amp; delivered orders</CardDescription>
          </div>
          <div className="text-right">
            <p className="text-xl font-bold">{formatCurrency(totalRevenue)}</p>
            <p className="text-xs text-muted-foreground">6-month total</p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {maxRevenue === 0 ? (
          <div className="flex h-[240px] items-center justify-center">
            <p className="text-sm text-muted-foreground">No revenue data yet</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={areaColor} stopOpacity={0.25} />
                  <stop offset="100%" stopColor={areaColor} stopOpacity={0} />
                </linearGradient>
              </defs>

              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />

              <XAxis
                dataKey="month"
                tick={{ fontSize: 12, fill: axisColor }}
                axisLine={false}
                tickLine={false}
              />

              <YAxis
                tickFormatter={(v: number) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
                tick={{ fontSize: 11, fill: axisColor }}
                axisLine={false}
                tickLine={false}
                width={42}
              />

              <Tooltip
                content={<ChartTooltip />}
                cursor={{ stroke: areaColor, strokeWidth: 1, strokeDasharray: "4 4" }}
              />

              <Area
                type="monotone"
                dataKey="revenue"
                stroke={areaColor}
                strokeWidth={2}
                fill="url(#salesGradient)"
                dot={false}
                activeDot={{
                  r: 5,
                  fill: areaColor,
                  stroke: "hsl(var(--background))",
                  strokeWidth: 2,
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  )
}
