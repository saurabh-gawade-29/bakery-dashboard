/**
 * QuotationDocument — @react-pdf/renderer component for generating Quotation PDFs.
 *
 * IMPORTANT: Server-side only. Do NOT import in client components.
 */

import { Document, Page, View, Text, StyleSheet } from "@react-pdf/renderer"
import { computeInvoiceTotals } from "@/features/invoices/lib/invoice.calculations"
import type { OrderDetail } from "@/server/repositories/order.repository"
import type { BusinessSnapshot } from "@/features/invoices/queries/invoice.queries"

// ─── Styles (shared palette with InvoiceDocument) ─────────────────

const C = {
  navy: "#0f172a",
  indigo: "#4f46e5",
  gray: "#64748b",
  grayLt: "#f8fafc",
  grayBdr: "#e2e8f0",
  green: "#16a34a",
  white: "#ffffff",
  black: "#111827",
} as const

const s = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 10,
    color: C.black,
    paddingTop: 44,
    paddingBottom: 52,
    paddingHorizontal: 48,
    backgroundColor: C.white,
  },
  headerRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 20 },
  bizName: { fontSize: 18, fontFamily: "Helvetica-Bold", color: C.navy, marginBottom: 3 },
  bizMeta: { fontSize: 8, color: C.gray, lineHeight: 1.5 },
  docTitle: { fontSize: 26, fontFamily: "Helvetica-Bold", color: C.navy, textAlign: "right" },
  metaRight: { fontSize: 8, color: C.gray, textAlign: "right", lineHeight: 1.7, marginTop: 6 },
  metaLabel: { fontFamily: "Helvetica-Bold", color: C.navy },
  metaVal: { color: C.gray },
  divider: { borderBottomWidth: 2, borderBottomColor: "#e0e7ff", marginBottom: 18 },
  sectionLabel: {
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    color: C.gray,
    letterSpacing: 1.5,
    textTransform: "uppercase",
    marginBottom: 4,
  },
  billName: { fontSize: 11, fontFamily: "Helvetica-Bold", marginBottom: 1 },
  billMeta: { fontSize: 9, color: C.gray, lineHeight: 1.5 },
  billToBlock: { marginBottom: 18 },

  tableHeader: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: C.grayBdr,
    paddingBottom: 5,
    marginBottom: 2,
  },
  tableHeaderText: {
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    color: C.gray,
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  tableRow: { flexDirection: "row", alignItems: "flex-start", paddingVertical: 6 },
  tableRowAlt: { backgroundColor: C.grayLt },
  descCol: { flex: 1, paddingRight: 12, fontSize: 9, lineHeight: 1.4 },
  qtyCol: { width: 30, textAlign: "center", fontSize: 9 },
  priceCol: { width: 62, textAlign: "right", fontSize: 9 },
  totalCol: { width: 70, textAlign: "right", fontSize: 9, fontFamily: "Helvetica-Bold" },

  totalsBlock: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 10,
    marginBottom: 16,
  },
  totalsInner: { width: 200 },
  totalsRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 4 },
  totalsLabel: { fontSize: 9, color: C.gray },
  totalsValue: { fontSize: 9, textAlign: "right" },
  totalsBold: { fontFamily: "Helvetica-Bold", color: C.black },
  totalsLarge: { fontSize: 12, fontFamily: "Helvetica-Bold" },
  totalsDivider: { borderBottomWidth: 1, borderBottomColor: C.grayBdr, marginVertical: 5 },
  totalsDividerThick: { borderBottomWidth: 2, borderBottomColor: C.black, marginVertical: 5 },
  totalsGreen: { color: C.green },

  termsBox: {
    backgroundColor: C.grayLt,
    borderWidth: 1,
    borderColor: C.grayBdr,
    borderRadius: 4,
    padding: 12,
    marginBottom: 14,
  },
  termsTitle: { fontSize: 8, fontFamily: "Helvetica-Bold", color: C.gray, marginBottom: 5 },
  termsBullet: { fontSize: 8, color: C.gray, marginBottom: 3, lineHeight: 1.4 },

  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
    color: C.gray,
    borderTopWidth: 1,
    borderTopColor: C.grayBdr,
    paddingTop: 8,
  },
})

// ─── Helpers ──────────────────────────────────────────────────────

function fmt(n: number): string {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(n)
}

function fmtDate(d: Date): string {
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
}

// ─── Document ─────────────────────────────────────────────────────

export function QuotationDocument({
  order,
  business,
  validDays = 30,
}: {
  order: OrderDetail
  business: BusinessSnapshot | null
  validDays?: number
}) {
  const lineItems = order.items.map((item) => ({
    description: [
      item.productNameSnapshot ?? item.recipeNameSnapshot ?? item.customDescription ?? "Item",
      item.variantLabelSnapshot ? `(${item.variantLabelSnapshot})` : null,
      item.cakeMessage ? `— Message: "${item.cakeMessage}"` : null,
    ]
      .filter(Boolean)
      .join(" "),
    quantity: item.quantity,
    unitPrice: item.effectiveUnitPrice,
  }))

  const totals = computeInvoiceTotals({
    items: lineItems,
    deliveryFee: order.deliveryFee ?? 0,
    discountType: order.discountType as "FIXED" | "PERCENTAGE" | null,
    discountValue: order.discountValue ?? 0,
    taxRate: order.taxRate ?? 0,
    amountPaid: 0,
  })

  const today = new Date()
  const validUntil = new Date(today)
  validUntil.setDate(validUntil.getDate() + validDays)

  return (
    <Document
      title={`Quotation ${order.orderNumber}`}
      author={business?.name ?? "My Bakery"}
      subject={`Quotation for ${order.customerName}`}
      creator="BakeryOS"
    >
      <Page size="A4" style={s.page}>
        {/* ── Header ──────────────────────────────────── */}
        <View style={s.headerRow}>
          <View>
            <Text style={s.bizName}>{business?.name ?? "My Bakery"}</Text>
            {business?.addressLine1 && <Text style={s.bizMeta}>{business.addressLine1}</Text>}
            {business?.addressLine2 && <Text style={s.bizMeta}>{business.addressLine2}</Text>}
            {(business?.city || business?.postcode) && (
              <Text style={s.bizMeta}>
                {[business.city, business.county, business.postcode].filter(Boolean).join(", ")}
              </Text>
            )}
            {business?.phone && <Text style={s.bizMeta}>{business.phone}</Text>}
            {business?.email && <Text style={s.bizMeta}>{business.email}</Text>}
            {business?.website && <Text style={s.bizMeta}>{business.website}</Text>}
          </View>

          <View>
            <Text style={s.docTitle}>QUOTATION</Text>
            <View style={s.metaRight}>
              <Text>
                <Text style={s.metaLabel}>Ref: </Text>
                <Text style={s.metaVal}>{order.orderNumber}</Text>
              </Text>
              <Text>
                <Text style={s.metaLabel}>Date: </Text>
                <Text style={s.metaVal}>{fmtDate(today)}</Text>
              </Text>
              <Text>
                <Text style={s.metaLabel}>Valid until: </Text>
                <Text style={s.metaVal}>{fmtDate(validUntil)}</Text>
              </Text>
              {order.eventDate && (
                <Text>
                  <Text style={s.metaLabel}>Event date: </Text>
                  <Text style={s.metaVal}>{fmtDate(new Date(order.eventDate))}</Text>
                </Text>
              )}
            </View>
          </View>
        </View>

        <View style={s.divider} />

        {/* ── Prepared For ────────────────────────────── */}
        <View style={s.billToBlock}>
          <Text style={s.sectionLabel}>Prepared For</Text>
          <Text style={s.billName}>{order.customerName}</Text>
          {order.customerEmail && <Text style={s.billMeta}>{order.customerEmail}</Text>}
          {order.customerPhone && <Text style={s.billMeta}>{order.customerPhone}</Text>}
        </View>

        {/* ── Items ────────────────────────────────────── */}
        <View style={s.tableHeader}>
          <Text style={[s.tableHeaderText, s.descCol] as any}>Description</Text>
          <Text style={[s.tableHeaderText, s.qtyCol] as any}>Qty</Text>
          <Text style={[s.tableHeaderText, s.priceCol] as any}>Unit price</Text>
          <Text style={[s.tableHeaderText, s.totalCol] as any}>Total</Text>
        </View>

        {lineItems.map((item, i) => (
          <View key={i} style={[s.tableRow, i % 2 === 1 ? s.tableRowAlt : {}] as any}>
            <Text style={s.descCol}>{item.description}</Text>
            <Text style={s.qtyCol}>{item.quantity}</Text>
            <Text style={s.priceCol}>{fmt(item.unitPrice)}</Text>
            <Text style={s.totalCol}>{fmt(item.quantity * item.unitPrice)}</Text>
          </View>
        ))}

        {/* ── Totals ──────────────────────────────────── */}
        <View style={s.totalsBlock}>
          <View style={s.totalsInner}>
            <View style={s.totalsRow}>
              <Text style={s.totalsLabel}>Subtotal</Text>
              <Text style={s.totalsValue}>{fmt(totals.subtotal)}</Text>
            </View>

            {(order.deliveryFee ?? 0) > 0 && (
              <View style={s.totalsRow}>
                <Text style={s.totalsLabel}>Delivery</Text>
                <Text style={s.totalsValue}>{fmt(order.deliveryFee!)}</Text>
              </View>
            )}

            {totals.discountAmount > 0 && (
              <View style={s.totalsRow}>
                <Text style={s.totalsLabel}>
                  {order.discountType === "PERCENTAGE"
                    ? `Discount (${order.discountValue}%)`
                    : "Discount"}
                </Text>
                <Text style={[s.totalsValue, s.totalsGreen] as any}>
                  −{fmt(totals.discountAmount)}
                </Text>
              </View>
            )}

            {(order.taxRate ?? 0) > 0 && (
              <View style={s.totalsRow}>
                <Text style={s.totalsLabel}>VAT ({order.taxRate}%)</Text>
                <Text style={s.totalsValue}>{fmt(totals.taxAmount)}</Text>
              </View>
            )}

            <View style={s.totalsDividerThick} />
            <View style={s.totalsRow}>
              <Text style={[s.totalsLabel, s.totalsBold, s.totalsLarge] as any}>
                Estimated total
              </Text>
              <Text style={[s.totalsValue, s.totalsBold, s.totalsLarge] as any}>
                {fmt(totals.totalAmount)}
              </Text>
            </View>

            {order.depositAmount > 0 && (
              <>
                <View style={s.totalsDivider} />
                <View style={s.totalsRow}>
                  <Text style={s.totalsLabel}>Deposit required</Text>
                  <Text style={s.totalsValue}>{fmt(order.depositAmount)}</Text>
                </View>
              </>
            )}
          </View>
        </View>

        {/* ── Terms ───────────────────────────────────── */}
        <View style={s.termsBox}>
          <Text style={s.termsTitle}>Terms &amp; Conditions</Text>
          <Text style={s.termsBullet}>
            • This quotation is valid for {validDays} days from the date of issue.
          </Text>
          <Text style={s.termsBullet}>
            • Prices are estimates and subject to confirmation on order.
          </Text>
          {order.depositAmount > 0 && (
            <Text style={s.termsBullet}>
              • A deposit of {fmt(order.depositAmount)} is required to confirm your order.
            </Text>
          )}
          <Text style={s.termsBullet}>
            • Full payment is due before collection or delivery unless otherwise agreed.
          </Text>
        </View>

        {/* ── Footer ──────────────────────────────────── */}
        <View style={s.footer} fixed>
          <Text>Thank you for your enquiry.</Text>
          <Text>{business?.vatNumber ? `VAT Reg: ${business.vatNumber}` : ""}</Text>
        </View>
      </Page>
    </Document>
  )
}
