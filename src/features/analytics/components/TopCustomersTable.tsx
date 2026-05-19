import Link from "next/link"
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
import { formatDate } from "@/lib/utils/dates"
import type { RepeatCustomer } from "@/features/analytics/queries/analytics.queries"

interface TopCustomersTableProps {
  data: RepeatCustomer[]
}

export function TopCustomersTable({ data }: TopCustomersTableProps) {
  if (data.length === 0) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Repeat Customers</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="py-4 text-center text-sm text-muted-foreground">
            No repeat customers in this period.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Repeat Customers</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Customer</TableHead>
              <TableHead className="text-right">Orders</TableHead>
              <TableHead className="text-right">Total Spend</TableHead>
              <TableHead className="text-right">Last Order</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((c) => (
              <TableRow key={c.customerId}>
                <TableCell>
                  <Link
                    href={`/customers/${c.customerId}`}
                    className="text-sm font-medium hover:underline"
                  >
                    {c.customerName}
                  </Link>
                </TableCell>
                <TableCell className="text-right text-sm">{c.orderCount}</TableCell>
                <TableCell className="text-right text-sm font-semibold">
                  {formatCurrency(c.totalSpend)}
                </TableCell>
                <TableCell className="text-right text-sm text-muted-foreground">
                  {formatDate(c.lastOrderDate)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
