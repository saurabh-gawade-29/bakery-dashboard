import type { Metadata } from "next"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { ChevronLeft } from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { requireAuth, assertPermission } from "@/lib/auth/session"
import { getOrder } from "@/features/orders/queries/order.queries"
import { getInvoiceForOrder } from "@/features/invoices/queries/invoice.queries"
import { formatCurrency } from "@/lib/utils/currency"
import { formatDate } from "@/lib/utils/dates"
import { NewInvoiceForm } from "@/features/invoices/components/NewInvoiceForm"

export const metadata: Metadata = { title: "New Invoice" }

interface PageProps {
  searchParams: Promise<{ orderId?: string }>
}

export default async function NewInvoicePage({ searchParams }: PageProps) {
  const { orderId } = await searchParams
  const user = await requireAuth()
  await assertPermission(user, "create", "invoices")

  if (!orderId) {
    // Redirect to orders to pick one
    redirect("/orders")
  }

  const [order, existingInvoice] = await Promise.all([
    getOrder(orderId),
    getInvoiceForOrder(orderId),
  ])

  if (!order) notFound()

  // If an invoice already exists, redirect to it
  if (existingInvoice) {
    redirect(`/invoices/${existingInvoice.id}`)
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href={`/orders/${orderId}`}
          className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          {order.orderNumber}
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">Generate invoice</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review the invoice details below, set a due date, and create.
        </p>
      </div>

      {/* Order summary card */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Order summary</CardTitle>
          <CardDescription>
            Invoice will be generated from {order.orderNumber} for {order.customerName}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-md border">
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/30">
                <tr>
                  <th className="px-3 py-2 text-left font-medium text-muted-foreground">Item</th>
                  <th className="px-3 py-2 text-center font-medium text-muted-foreground">Qty</th>
                  <th className="px-3 py-2 text-right font-medium text-muted-foreground">
                    Unit price
                  </th>
                  <th className="px-3 py-2 text-right font-medium text-muted-foreground">
                    Line total
                  </th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr key={item.id} className="border-b last:border-0">
                    <td className="px-3 py-2 align-top">
                      <p className="font-medium">
                        {item.productNameSnapshot ??
                          item.recipeNameSnapshot ??
                          item.customDescription ??
                          "Item"}
                      </p>
                      {item.variantLabelSnapshot && (
                        <p className="text-xs text-muted-foreground">{item.variantLabelSnapshot}</p>
                      )}
                      {item.isAddon && (
                        <Badge variant="outline" className="mt-0.5 text-[10px]">
                          Add-on
                        </Badge>
                      )}
                    </td>
                    <td className="px-3 py-2 text-center">{item.quantity}</td>
                    <td className="px-3 py-2 text-right">
                      {formatCurrency(item.effectiveUnitPrice)}
                    </td>
                    <td className="px-3 py-2 text-right font-medium">
                      {formatCurrency(item.lineTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t bg-muted/20">
                <tr>
                  <td colSpan={3} className="px-3 py-2 text-right text-sm font-medium">
                    Subtotal
                  </td>
                  <td className="px-3 py-2 text-right font-medium">
                    {formatCurrency(order.subtotal ?? 0)}
                  </td>
                </tr>
                {(order.deliveryFee ?? 0) > 0 && (
                  <tr>
                    <td colSpan={3} className="px-3 py-2 text-right text-sm text-muted-foreground">
                      Delivery
                    </td>
                    <td className="px-3 py-2 text-right text-muted-foreground">
                      {formatCurrency(order.deliveryFee!)}
                    </td>
                  </tr>
                )}
                {(order.taxRate ?? 0) > 0 && (
                  <tr>
                    <td colSpan={3} className="px-3 py-2 text-right text-sm text-muted-foreground">
                      VAT ({order.taxRate}%)
                    </td>
                    <td className="px-3 py-2 text-right text-muted-foreground">
                      {formatCurrency(order.taxAmount ?? 0)}
                    </td>
                  </tr>
                )}
                <tr className="border-t">
                  <td colSpan={3} className="px-3 py-2 text-right font-semibold">
                    Total
                  </td>
                  <td className="px-3 py-2 text-right text-lg font-bold">
                    {formatCurrency(order.totalAmount ?? 0)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Invoice form */}
      <NewInvoiceForm order={order} />
    </div>
  )
}
