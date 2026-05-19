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
import type { BestSeller } from "@/features/analytics/queries/analytics.queries"

interface BestSellersTableProps {
  data: BestSeller[]
}

export function BestSellersTable({ data }: BestSellersTableProps) {
  if (data.length === 0) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Best Selling Products</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="py-4 text-center text-sm text-muted-foreground">
            No order data for this period.
          </p>
        </CardContent>
      </Card>
    )
  }

  const maxRevenue = data[0].revenue

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Best Selling Products</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-6 pl-4">#</TableHead>
              <TableHead>Product</TableHead>
              <TableHead className="text-right">Units</TableHead>
              <TableHead className="text-right">Avg Price</TableHead>
              <TableHead className="text-right">Revenue</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((item, idx) => (
              <TableRow key={item.name}>
                <TableCell className="pl-4 text-sm text-muted-foreground">{idx + 1}</TableCell>
                <TableCell>
                  <div>
                    <p className="text-sm font-medium">{item.name}</p>
                    <div className="mt-1 h-1 overflow-hidden rounded-full bg-indigo-500/20">
                      <div
                        className="h-full rounded-full bg-indigo-500 transition-all"
                        style={{ width: `${(item.revenue / maxRevenue) * 100}%` }}
                      />
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-right text-sm">{item.quantity}</TableCell>
                <TableCell className="text-right text-sm">
                  {formatCurrency(item.avgUnitPrice)}
                </TableCell>
                <TableCell className="text-right text-sm font-semibold">
                  {formatCurrency(item.revenue)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
