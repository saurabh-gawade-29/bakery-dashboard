import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ChevronLeft, Printer, Download, ExternalLink, CreditCard, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { requireAuth } from "@/lib/auth/session"
import { can } from "@/lib/permissions/can"
import { formatCurrency } from "@/lib/utils/currency"
import { formatDate, formatDateTime } from "@/lib/utils/dates"
import { getInvoice } from "@/features/invoices/queries/invoice.queries"
import { InvoiceStatusBadge } from "@/features/invoices/components/InvoiceStatusBadge"
import { PrintableInvoice } from "@/features/invoices/components/PrintableInvoice"
import { RecordPaymentDialog } from "@/features/invoices/components/RecordPaymentDialog"
import { InvoiceActions } from "@/features/invoices/components/InvoiceActions"
import { PAYMENT_METHOD_LABELS } from "@/features/invoices/schemas/invoice.schema"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const invoice = await getInvoice(id)
  return { title: invoice ? `Invoice ${invoice.invoiceNumber}` : "Invoice" }
}

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function InvoiceDetailPage({ params }: PageProps) {
  const { id } = await params
  const user = await requireAuth()
  const canRecord = can(user, "create", "payments")
  const canVoid = can(user, "void", "invoices")
  const canUpdate = can(user, "update", "invoices")
  const canExport = can(user, "export", "invoices")

  const invoice = await getInvoice(id)
  if (!invoice) notFound()

  const isVoid = invoice.status === "VOID"
  const isPaid = invoice.status === "PAID"

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* ── Breadcrumb + header ──────────────────────────────────── */}
      <div>
        <Link
          href="/invoices"
          className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          Invoices
        </Link>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">{invoice.invoiceNumber}</h1>
              <InvoiceStatusBadge status={invoice.status} />
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              <Link href={`/customers/${invoice.customerId}`} className="hover:underline">
                {invoice.customerName}
              </Link>
              {" · "}
              <Link href={`/orders/${invoice.orderId}`} className="hover:underline">
                {invoice.orderNumber}
              </Link>
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            {/* Print */}
            <Button variant="outline" size="sm" asChild>
              <Link href={`/print/invoices/${id}`} target="_blank">
                <Printer className="mr-2 h-4 w-4" />
                Print
              </Link>
            </Button>

            {/* PDF Download */}
            {canExport && (
              <Button variant="outline" size="sm" asChild>
                <a href={`/api/invoices/${id}/pdf`} download>
                  <Download className="mr-2 h-4 w-4" />
                  PDF
                </a>
              </Button>
            )}

            {/* Record payment */}
            {canRecord && !isVoid && !isPaid && (
              <RecordPaymentDialog invoiceId={invoice.id} balanceDue={invoice.balanceDue} />
            )}

            {/* Admin actions (status / void) */}
            {(canUpdate || canVoid) && (
              <InvoiceActions invoice={invoice} canUpdate={canUpdate} canVoid={canVoid} />
            )}
          </div>
        </div>
      </div>

      {/* ── KPI cards ────────────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{formatCurrency(invoice.totalAmount)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-sm font-medium text-muted-foreground">Paid</CardTitle>
          </CardHeader>
          <CardContent>
            <p
              className={`text-2xl font-bold ${invoice.amountPaid > 0 ? "text-emerald-600" : "text-muted-foreground"}`}
            >
              {formatCurrency(invoice.amountPaid)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-sm font-medium text-muted-foreground">Balance due</CardTitle>
          </CardHeader>
          <CardContent>
            <p
              className={`text-2xl font-bold ${
                invoice.balanceDue === 0
                  ? "text-emerald-600"
                  : isVoid
                    ? "text-muted-foreground line-through"
                    : "text-destructive"
              }`}
            >
              {formatCurrency(invoice.balanceDue)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* ── Payment history ──────────────────────────────────────── */}
      {invoice.payments.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <CreditCard className="h-4 w-4" />
              Payment history
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="divide-y text-sm">
              {invoice.payments.map((p) => (
                <div key={p.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <span className="font-medium">{formatCurrency(p.amount)}</span>
                    <span className="mx-2 text-muted-foreground">·</span>
                    <Badge variant="outline" className="text-xs capitalize">
                      {PAYMENT_METHOD_LABELS[p.method as keyof typeof PAYMENT_METHOD_LABELS] ??
                        p.method}
                    </Badge>
                    {p.reference && (
                      <span className="ml-2 text-xs text-muted-foreground">Ref: {p.reference}</span>
                    )}
                    {p.notes && <p className="mt-0.5 text-xs text-muted-foreground">{p.notes}</p>}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground">
                      {formatDate(new Date(p.paidAt))}
                      {p.recordedByName && ` · ${p.recordedByName}`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Invoice preview ──────────────────────────────────────── */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
            Invoice preview
          </h2>
          <Button variant="ghost" size="sm" asChild>
            <Link href={`/print/invoices/${id}`} target="_blank">
              <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
              Open full screen
            </Link>
          </Button>
        </div>
        <div className="overflow-hidden rounded-lg border shadow-sm">
          <PrintableInvoice invoice={invoice} />
        </div>
      </div>

      {/* ── Meta footer ──────────────────────────────────────────── */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs text-muted-foreground">
          <span>
            Issued {formatDateTime(new Date(invoice.issuedAt))}
            {invoice.createdByName && ` by ${invoice.createdByName}`}
          </span>
          <span>Updated {formatDate(new Date(invoice.updatedAt))}</span>
        </CardContent>
      </Card>
    </div>
  )
}
