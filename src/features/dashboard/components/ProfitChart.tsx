"use client"

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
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
  const cost = payload.find((p) => p.dataKey === "cost")?.value ?? 0
  const profit = (revenue as number) - (cost as number)

  return (
    <div className="rounded-lg border bg-card px-3 py-2 shadow-lg">
      <p className="mb-1.5 text-xs font-medium text-muted-foreground">{label}</p>
      <div className="space-y-0.5">
        <p className="text-xs">
          <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-emerald-500" />
          Revenue: <span className="font-semibold">{formatCurrency(revenue as number)}</span>
        </p>
        <p className="text-xs">
          <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-rose-500" />
          Cost: <span className="font-semibold">{formatCurrency(cost as number)}</span>
        </p>
        <p className="mt-0.5 border-t pt-0.5 text-xs">
          Profit:{" "}
          <span
            className={`font-semibold ${profit >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"}`}
          >
            {formatCurrency(profit)}
          </span>
        </p>
      </div>
    </div>
  )
}

// ── Custom legend ─────────────────────────────────────────────────

function ChartLegend() {
  return (
    <div className="flex items-center justify-end gap-4 text-xs text-muted-foreground">
      <span className="flex items-center gap-1.5">
        <span className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-500" />
        Revenue
      </span>
      <span className="flex items-center gap-1.5">
        <span className="inline-block h-2.5 w-2.5 rounded-sm bg-rose-500" />
        Cost
      </span>
    </div>
  )
}

// ── Component ─────────────────────────────────────────────────────

interface ProfitChartProps {
  data: MonthlyDataPoint[]
}

export function ProfitChart({ data }: ProfitChartProps) {
  const { resolvedTheme } = useTheme()
  const isDark = resolvedTheme === "dark"

  const gridColor = isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)"
  const axisColor = isDark ? "#6b7280" : "#9ca3af"
  const revenueColor = "#22c55e" // green-500
  const costColor = "#f43f5e" // rose-500

  const totalProfit = data.reduce((s, d) => s + d.profit, 0)
  const hasData = data.some((d) => d.revenue > 0 || d.cost > 0)

  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-base font-semibold">Revenue vs Cost</CardTitle>
            <CardDescription>Last 6 months · gross profit margin</CardDescription>
          </div>
          <div className="text-right">
            <p className={`text-xl font-bold ${totalProfit >= 0 ? "" : "text-destructive"}`}>
              {formatCurrency(totalProfit)}
            </p>
            <p className="text-xs text-muted-foreground">6-month profit</p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        <ChartLegend />

        {!hasData ? (
          <div className="flex h-[240px] items-center justify-center">
            <p className="text-sm text-muted-foreground">No cost data yet</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart
              data={data}
              margin={{ top: 8, right: 4, left: 0, bottom: 0 }}
              barCategoryGap="30%"
              barGap={2}
            >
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
                cursor={{ fill: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)" }}
              />

              <Legend content={() => null} />

              <Bar
                dataKey="revenue"
                name="Revenue"
                fill={revenueColor}
                radius={[3, 3, 0, 0]}
                maxBarSize={32}
              />
              <Bar
                dataKey="cost"
                name="Cost"
                fill={costColor}
                radius={[3, 3, 0, 0]}
                maxBarSize={32}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  )
}
