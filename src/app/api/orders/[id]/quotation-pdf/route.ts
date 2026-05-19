/**
 * GET /api/orders/[id]/quotation-pdf
 *
 * Generates and streams a quotation PDF for a given order.
 * No Invoice record is created — quotations are ephemeral.
 */

import { type NextRequest, NextResponse } from "next/server"
import React from "react"
import { renderToBuffer } from "@react-pdf/renderer"
import { assertAuth } from "@/lib/auth/session"
import { can } from "@/lib/permissions/can"
import { getOrder } from "@/features/orders/queries/order.queries"
import { getBusinessSnapshot } from "@/features/invoices/queries/invoice.queries"
import { QuotationDocument } from "@/features/invoices/components/QuotationDocument"

export const runtime = "nodejs"

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await assertAuth()
    if (!can(user, "read", "orders")) {
      return new NextResponse("Forbidden", { status: 403 })
    }

    const { id } = await params
    const [order, business] = await Promise.all([getOrder(id), getBusinessSnapshot()])

    if (!order) {
      return new NextResponse("Order not found", { status: 404 })
    }

    const buffer = await renderToBuffer(
      React.createElement(QuotationDocument, { order, business, validDays: 30 }) as any
    )

    const filename = `Quote-${order.orderNumber}.pdf`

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
    console.error("[PDF] Quotation PDF generation failed:", err)
    return new NextResponse("Failed to generate PDF", { status: 500 })
  }
}
