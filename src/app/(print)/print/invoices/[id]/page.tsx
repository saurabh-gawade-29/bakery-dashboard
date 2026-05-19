import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { requireAuth } from "@/lib/auth/session"
import { getInvoice } from "@/features/invoices/queries/invoice.queries"
import { PrintableInvoice } from "@/features/invoices/components/PrintableInvoice"
import { PrintControls } from "@/features/invoices/components/PrintControls"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const invoice = await getInvoice(id)
  return {
    title: invoice ? `${invoice.invoiceNumber} — Invoice` : "Invoice",
  }
}

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function PrintInvoicePage({ params }: PageProps) {
  const { id } = await params
  await requireAuth()

  const invoice = await getInvoice(id)
  if (!invoice) notFound()

  return (
    <>
      {/* Print controls bar — hidden when printing */}
      <PrintControls
        filename={`${invoice.invoiceNumber}.pdf`}
        pdfHref={`/api/invoices/${id}/pdf`}
        backHref={`/invoices/${id}`}
      />

      {/* The printable document */}
      <PrintableInvoice invoice={invoice} />
    </>
  )
}
