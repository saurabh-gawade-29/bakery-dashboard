import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatCurrency } from "@/lib/utils/currency"
import type { DeliveryReportRow } from "@/features/analytics/queries/analytics.queries"

interface DeliveryReportProps {
  data: DeliveryReportRow[]
}

export function DeliveryReport({ data }: DeliveryReportProps) {
  const totals = data.reduce(
    (acc, row) => ({
      deliveries: acc.deliveries + row.deliveries,
      revenue: acc.revenue + row.revenue,
      internalCost: acc.internalCost + row.internalCost,
      profit: acc.profit + row.profit,
    }),
    { deliveries: 0, revenue: 0, internalCost: 0, profit: 0 }
  )

  if (data.length === 0) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Delivery P&L</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="py-4 text-center text-sm text-muted-foreground">
            No completed deliveries in this period.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Delivery P&L</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Month</TableHead>
              <TableHead className="text-right">Deliveries</TableHead>
              <TableHead className="text-right">Revenue</TableHead>
              <TableHead className="text-right">Cost</TableHead>
              <TableHead className="text-right">Profit</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((row) => (
              <TableRow key={row.month}>
                <TableCell className="text-sm">{row.month}</TableCell>
                <TableCell className="text-right text-sm">{row.deliveries}</TableCell>
                <TableCell className="text-right text-sm">{formatCurrency(row.revenue)}</TableCell>
                <TableCell className="text-right text-sm text-amber-600">
                  {formatCurrency(row.internalCost)}
                </TableCell>
                <TableCell
                  className={`text-right text-sm font-medium ${
                    row.profit >= 0 ? "text-emerald-600" : "text-destructive"
                  }`}
                >
                  {formatCurrency(row.profit)}
                </TableCell>
              </TableRow>
            ))}
            {/* Totals row */}
            <TableRow className="border-t-2 font-semibold">
              <TableCell className="text-sm">Total</TableCell>
              <TableCell className="text-right text-sm">{totals.deliveries}</TableCell>
              <TableCell className="text-right text-sm">{formatCurrency(totals.revenue)}</TableCell>
              <TableCell className="text-right text-sm text-amber-600">
                {formatCurrency(totals.internalCost)}
              </TableCell>
              <TableCell
                className={`text-right text-sm ${
                  totals.profit >= 0 ? "text-emerald-600" : "text-destructive"
                }`}
              >
                {formatCurrency(totals.profit)}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
