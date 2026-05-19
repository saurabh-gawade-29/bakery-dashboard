"use client"

import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { OrderStatusBreakdown } from "@/features/analytics/queries/analytics.queries"

const STATUS_COLORS: Record<string, string> = {
  INQUIRY: "#94a3b8",
  QUOTED: "#f59e0b",
  CONFIRMED: "#3b82f6",
  IN_PROGRESS: "#8b5cf6",
  READY: "#06b6d4",
  OUT_FOR_DELIVERY: "#6366f1",
  DELIVERED: "#10b981",
  COMPLETED: "#22c55e",
  CANCELLED: "#ef4444",
}

const STATUS_LABELS: Record<string, string> = {
  INQUIRY: "Inquiry",
  QUOTED: "Quoted",
  CONFIRMED: "Confirmed",
  IN_PROGRESS: "In Progress",
  READY: "Ready",
  OUT_FOR_DELIVERY: "Out for Delivery",
  DELIVERED: "Delivered",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function CustomTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null
  const entry = payload[0]
  return (
    <div className="rounded-lg border bg-background p-3 text-sm shadow-md">
      <p className="font-semibold">{STATUS_LABELS[entry.name] ?? entry.name}</p>
      <p className="text-muted-foreground">{entry.value} orders</p>
    </div>
  )
}

interface OrderStatusChartProps {
  data: OrderStatusBreakdown[]
}

export function OrderStatusChart({ data }: OrderStatusChartProps) {
  const chartData = data.map((d) => ({ name: d.status, value: d.count }))

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Orders by Status</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={260}>
          <PieChart>
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              outerRadius={90}
              innerRadius={50}
              paddingAngle={2}
            >
              {chartData.map((entry) => (
                <Cell key={entry.name} fill={STATUS_COLORS[entry.name] ?? "#94a3b8"} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
            <Legend
              formatter={(value) => STATUS_LABELS[value] ?? value}
              iconSize={10}
              wrapperStyle={{ fontSize: "11px" }}
            />
          </PieChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
