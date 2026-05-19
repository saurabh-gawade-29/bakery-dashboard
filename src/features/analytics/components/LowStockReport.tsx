import Link from "next/link"
import { AlertTriangle } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import type { LowStockItem } from "@/features/analytics/queries/analytics.queries"

interface LowStockReportProps {
  data: LowStockItem[]
}

export function LowStockReport({ data }: LowStockReportProps) {
  if (data.length === 0) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            Low Stock Alerts
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="py-4 text-center text-sm font-medium text-emerald-600">
            All ingredients are adequately stocked.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <AlertTriangle className="h-4 w-4 text-amber-500" />
          Low Stock Alerts
          <Badge variant="destructive" className="ml-auto text-xs">
            {data.length} items
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ingredient</TableHead>
              <TableHead className="text-right">In Stock</TableHead>
              <TableHead className="text-right">Threshold</TableHead>
              <TableHead className="text-right">Deficit</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <Link
                    href={`/inventory/${item.id}`}
                    className="text-sm font-medium hover:underline"
                  >
                    {item.name}
                  </Link>
                  <span className="ml-1 text-xs text-muted-foreground">{item.unit}</span>
                </TableCell>
                <TableCell className="text-right text-sm text-destructive">
                  {item.currentStock}
                </TableCell>
                <TableCell className="text-right text-sm text-muted-foreground">
                  {item.lowStockThreshold}
                </TableCell>
                <TableCell className="text-right text-sm font-medium text-amber-600">
                  -{item.deficit}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
