import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import {
  ChevronLeft,
  Pencil,
  User,
  Calendar,
  Clock,
  MessageSquare,
  FileText,
  Receipt,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { requireAuth } from "@/lib/auth/session"
import { can } from "@/lib/permissions/can"
import { formatCurrency } from "@/lib/utils/currency"
import { formatDate, formatDateTime } from "@/lib/utils/dates"
import { getOrder } from "@/features/orders/queries/order.queries"
import { getInvoiceForOrder } from "@/features/invoices/queries/invoice.queries"
import { OrderStatusBadge } from "@/features/orders/components/OrderStatusBadge"
import { OrderStatusTimeline } from "@/features/orders/components/OrderStatusTimeline"
import { OrderStatusUpdate } from "@/features/orders/components/OrderStatusUpdate"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const order = await getOrder(id)
  return { title: order ? order.orderNumber : "Order" }
}

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function OrderDetailPage({ params }: PageProps) {
  const { id } = await params
  const user = await requireAuth()
  const isAdmin = user.role === "ADMIN"
  const showCost = can(user, "read", "pricing")

  const [order, invoice] = await Promise.all([getOrder(id), getInvoiceForOrder(id)])
  if (!order) notFound()

  const canCreateInvoice = can(user, "create", "invoices")

  const mainItems = order.items.filter((i) => !i.isAddon)
  const addonItems = order.items.filter((i) => i.isAddon)

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* ── Breadcrumb + header ────────────────────────────────── */}
      <div>
        <Link
          href="/orders"
          className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          Orders
        </Link>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">{order.orderNumber}</h1>
              <OrderStatusBadge status={order.status} />
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              <Link href={`/customers/${order.customerId}`} className="hover:underline">
                {order.customerName}
              </Link>
              {order.staffName && <span> · Assigned to {order.staffName}</span>}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            {/* Quote PDF — shown for early-stage orders */}
            {(order.status === "INQUIRY" || order.status === "QUOTED") && (
              <Button variant="outline" size="sm" asChild>
                <Link href={`/print/orders/${id}/quotation`} target="_blank">
                  <Receipt className="mr-2 h-4 w-4" />
                  Quote
                </Link>
              </Button>
            )}

            {/* Invoice — show existing or generate new */}
            {invoice ? (
              <Button variant="outline" size="sm" asChild>
                <Link href={`/invoices/${invoice.id}`}>
                  <FileText className="mr-2 h-4 w-4" />
                  Invoice
                </Link>
              </Button>
            ) : canCreateInvoice && order.status !== "INQUIRY" && order.status !== "CANCELLED" ? (
              <Button variant="outline" size="sm" asChild>
                <Link href={`/invoices/new?orderId=${id}`}>
                  <FileText className="mr-2 h-4 w-4" />
                  Generate invoice
                </Link>
              </Button>
            ) : null}

            <OrderStatusUpdate orderId={order.id} currentStatus={order.status} isAdmin={isAdmin} />
            <Button variant="outline" size="sm" asChild>
              <Link href={`/orders/${id}/edit`}>
                <Pencil className="mr-2 h-4 w-4" />
                Edit
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* ── KPI row ────────────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">
              {order.totalAmount !== null ? formatCurrency(order.totalAmount) : "—"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Balance due</CardTitle>
          </CardHeader>
          <CardContent>
            <p
              className={`text-2xl font-bold ${order.balanceDue === 0 ? "text-emerald-600" : "text-destructive"}`}
            >
              {order.balanceDue !== null ? formatCurrency(order.balanceDue) : "—"}
            </p>
            {order.depositPaid && order.depositAmount > 0 && (
              <p className="mt-1 text-xs text-muted-foreground">
                Deposit of {formatCurrency(order.depositAmount)} received
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Event date</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mt-1 text-2xl text-sm font-bold leading-tight">
              {order.eventDate ? formatDate(order.eventDate) : "—"}
            </p>
            {order.dueDate && (
              <p className="mt-1 text-xs text-muted-foreground">Due: {formatDate(order.dueDate)}</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Customer + notes ───────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <User className="h-4 w-4" />
              Customer
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <Link href={`/customers/${order.customerId}`} className="font-medium hover:underline">
              {order.customerName}
            </Link>
            {order.customerEmail && (
              <p className="text-muted-foreground">
                <a href={`mailto:${order.customerEmail}`} className="hover:underline">
                  {order.customerEmail}
                </a>
              </p>
            )}
            {order.customerPhone && (
              <p className="text-muted-foreground">
                <a href={`tel:${order.customerPhone}`} className="hover:underline">
                  {order.customerPhone}
                </a>
              </p>
            )}
          </CardContent>
        </Card>

        {(order.customerNotes || order.internalNotes) && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <MessageSquare className="h-4 w-4" />
                Notes
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {order.customerNotes && (
                <div>
                  <p className="mb-1 text-xs font-medium text-muted-foreground">Customer</p>
                  <p className="whitespace-pre-wrap text-muted-foreground">{order.customerNotes}</p>
                </div>
              )}
              {order.customerNotes && order.internalNotes && <Separator />}
              {order.internalNotes && (
                <div>
                  <p className="mb-1 text-xs font-medium text-muted-foreground">Internal</p>
                  <p className="whitespace-pre-wrap text-muted-foreground">{order.internalNotes}</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* ── Order items ────────────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Items</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">Unit price</TableHead>
                <TableHead className="text-right">Total</TableHead>
                {showCost && <TableHead className="text-right">Cost</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {mainItems.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <div>
                      <p className="text-sm font-medium">{item.productNameSnapshot}</p>
                      {item.variantLabelSnapshot && (
                        <p className="text-xs text-muted-foreground">{item.variantLabelSnapshot}</p>
                      )}
                      {item.customDescription && (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {item.customDescription}
                        </p>
                      )}
                      {item.cakeMessage && (
                        <p className="mt-0.5 text-xs text-blue-600 dark:text-blue-400">
                          🎂 &quot;{item.cakeMessage}&quot;
                        </p>
                      )}
                      {item.notes && (
                        <p className="mt-0.5 text-xs italic text-muted-foreground">{item.notes}</p>
                      )}
                      {item.unitPriceOverride !== null && (
                        <Badge
                          variant="outline"
                          className="mt-1 border-amber-300 text-xs text-amber-600"
                        >
                          Price adjusted
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right text-sm">{item.quantity}</TableCell>
                  <TableCell className="text-right text-sm">
                    {formatCurrency(item.effectiveUnitPrice)}
                    {item.unitPriceOverride !== null && (
                      <span className="ml-1 text-xs text-muted-foreground line-through">
                        {formatCurrency(item.unitPriceSnapshot)}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-right text-sm font-medium">
                    {formatCurrency(item.lineTotal)}
                  </TableCell>
                  {showCost && (
                    <TableCell className="text-right text-sm text-muted-foreground">
                      {formatCurrency(item.totalCostSnapshot)}
                    </TableCell>
                  )}
                </TableRow>
              ))}

              {addonItems.length > 0 && (
                <>
                  <TableRow>
                    <TableCell colSpan={showCost ? 5 : 4} className="py-1">
                      <p className="text-xs font-medium text-muted-foreground">Addons</p>
                    </TableCell>
                  </TableRow>
                  {addonItems.map((item) => (
                    <TableRow key={item.id} className="bg-muted/20">
                      <TableCell>
                        <div>
                          <p className="text-sm">{item.productNameSnapshot}</p>
                          {item.variantLabelSnapshot && (
                            <p className="text-xs text-muted-foreground">
                              {item.variantLabelSnapshot}
                            </p>
                          )}
                          {item.notes && (
                            <p className="text-xs italic text-muted-foreground">{item.notes}</p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right text-sm">{item.quantity}</TableCell>
                      <TableCell className="text-right text-sm">
                        {formatCurrency(item.effectiveUnitPrice)}
                      </TableCell>
                      <TableCell className="text-right text-sm font-medium">
                        {formatCurrency(item.lineTotal)}
                      </TableCell>
                      {showCost && (
                        <TableCell className="text-right text-sm text-muted-foreground">
                          {formatCurrency(item.totalCostSnapshot)}
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* ── Pricing summary ────────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Pricing</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="ml-auto max-w-sm space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{order.subtotal !== null ? formatCurrency(order.subtotal) : "—"}</span>
            </div>
            {order.deliveryFee !== null && order.deliveryFee > 0 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Delivery</span>
                <span>{formatCurrency(order.deliveryFee)}</span>
              </div>
            )}
            {order.discountAmount !== null && order.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-600">
                <span>Discount</span>
                <span>−{formatCurrency(order.discountAmount)}</span>
              </div>
            )}
            {order.taxAmount !== null && order.taxAmount > 0 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  Tax {order.taxRate ? `(${order.taxRate}%)` : ""}
                </span>
                <span>{formatCurrency(order.taxAmount)}</span>
              </div>
            )}
            <Separator />
            <div className="flex justify-between font-semibold">
              <span>Total</span>
              <span>{order.totalAmount !== null ? formatCurrency(order.totalAmount) : "—"}</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>Deposit</span>
              <span className={order.depositPaid ? "text-emerald-600" : ""}>
                {order.depositAmount > 0
                  ? `${formatCurrency(order.depositAmount)} ${order.depositPaid ? "✓ received" : "(pending)"}`
                  : "—"}
              </span>
            </div>
            <div className="flex justify-between pt-1 text-base font-bold">
              <span>Balance due</span>
              <span
                className={
                  order.balanceDue === 0
                    ? "text-emerald-600"
                    : order.balanceDue !== null && order.balanceDue > 0
                      ? "text-destructive"
                      : ""
                }
              >
                {order.balanceDue !== null ? formatCurrency(order.balanceDue) : "—"}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── Status history ─────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock className="h-4 w-4" />
              Status history
            </CardTitle>
          </CardHeader>
          <CardContent>
            <OrderStatusTimeline history={order.statusHistory} />
          </CardContent>
        </Card>

        {/* Meta */}
        <Card className="self-start">
          <CardContent className="space-y-2 py-4 text-sm text-muted-foreground">
            <div>
              <span className="font-medium text-foreground">Created</span>{" "}
              {formatDateTime(order.createdAt)}
            </div>
            <div>
              <span className="font-medium text-foreground">Updated</span>{" "}
              {formatDateTime(order.updatedAt)}
            </div>
            {order.stockDeducted && (
              <Badge variant="secondary" className="text-xs">
                Stock deducted
              </Badge>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
