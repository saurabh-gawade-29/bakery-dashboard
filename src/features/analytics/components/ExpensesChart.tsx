"use client"

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { formatCurrency } from "@/lib/utils/currency"
import type { ExpenseByCategory } from "@/features/analytics/queries/analytics.queries"

const CATEGORY_COLORS: Record<string, string> = {
  INGREDIENTS: "#6366f1",
  EQUIPMENT: "#8b5cf6",
  PACKAGING: "#06b6d4",
  UTILITIES: "#f59e0b",
  RENT: "#ef4444",
  MARKETING: "#ec4899",
  STAFF: "#10b981",
  DELIVERY: "#3b82f6",
  MAINTENANCE: "#f97316",
  OTHER: "#94a3b8",
}

const CATEGORY_LABELS: Record<string, string> = {
  INGREDIENTS: "Ingredients",
  EQUIPMENT: "Equipment",
  PACKAGING: "Packaging",
  UTILITIES: "Utilities",
  RENT: "Rent",
  MARKETING: "Marketing",
  STAFF: "Staff",
  DELIVERY: "Delivery",
  MAINTENANCE: "Maintenance",
  OTHER: "Other",
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border bg-background p-3 text-sm shadow-md">
      <p className="font-semibold">{CATEGORY_LABELS[label] ?? label}</p>
      <p className="text-muted-foreground">{formatCurrency(payload[0].value)}</p>
    </div>
  )
}

interface ExpensesChartProps {
  data: ExpenseByCategory[]
}

export function ExpensesChart({ data }: ExpensesChartProps) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Expenses by Category</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart
            data={data}
            margin={{ top: 4, right: 16, left: 0, bottom: 24 }}
            layout="vertical"
          >
            <CartesianGrid strokeDasharray="3 3" horizontal={false} className="stroke-muted" />
            <XAxis
              type="number"
              tickFormatter={(v) => `₹${(v / 1000).toFixed(1)}k`}
              tick={{ fontSize: 11 }}
            />
            <YAxis
              type="category"
              dataKey="category"
              tickFormatter={(v) => CATEGORY_LABELS[v] ?? v}
              tick={{ fontSize: 11 }}
              width={80}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="amount" name="Amount" radius={[0, 4, 4, 0]}>
              {data.map((entry) => (
                <Cell key={entry.category} fill={CATEGORY_COLORS[entry.category] ?? "#94a3b8"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
