import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { requireAuth } from "@/lib/auth/session"
import { getOrder } from "@/features/orders/queries/order.queries"
import { getBusinessSnapshot } from "@/features/invoices/queries/invoice.queries"
import { PrintableQuotation } from "@/features/invoices/components/PrintableQuotation"
import { PrintControls } from "@/features/invoices/components/PrintControls"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const order = await getOrder(id)
  return {
    title: order ? `Quotation — ${order.orderNumber}` : "Quotation",
  }
}

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function PrintQuotationPage({ params }: PageProps) {
  const { id } = await params
  await requireAuth()

  const [order, business] = await Promise.all([getOrder(id), getBusinessSnapshot()])
  if (!order) notFound()

  return (
    <>
      <PrintControls
        filename={`Quote-${order.orderNumber}.pdf`}
        pdfHref={`/api/orders/${id}/quotation-pdf`}
        backHref={`/orders/${id}`}
      />

      <PrintableQuotation order={order} business={business} />
    </>
  )
}
