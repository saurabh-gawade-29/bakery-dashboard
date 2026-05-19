/**
 * GET /api/invoices/[id]/pdf
 *
 * Streams a PDF of the invoice using @react-pdf/renderer.
 * Requires authentication and invoice read permission.
 */

import { type NextRequest, NextResponse } from "next/server"
import React from "react"
import { renderToBuffer } from "@react-pdf/renderer"
import { assertAuth } from "@/lib/auth/session"
import { can } from "@/lib/permissions/can"
import { getInvoice } from "@/features/invoices/queries/invoice.queries"
import { InvoiceDocument } from "@/features/invoices/components/InvoiceDocument"

export const runtime = "nodejs"

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await assertAuth()
    if (!can(user, "read", "invoices")) {
      return new NextResponse("Forbidden", { status: 403 })
    }

    const { id } = await params
    const invoice = await getInvoice(id)
    if (!invoice) {
      return new NextResponse("Invoice not found", { status: 404 })
    }

    const buffer = await renderToBuffer(React.createElement(InvoiceDocument, { invoice }) as any)

    const filename = `${invoice.invoiceNumber}.pdf`

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": buffer.length.toString(),
        "Cache-Control": "no-store",
      },
    })
  } catch (err) {
    console.error("[PDF] Invoice PDF generation failed:", err)
    return new NextResponse("Failed to generate PDF", { status: 500 })
  }
}
