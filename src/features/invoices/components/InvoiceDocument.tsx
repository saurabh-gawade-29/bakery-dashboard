/**
 * InvoiceDocument — @react-pdf/renderer component for generating Invoice PDFs.
 *
 * IMPORTANT: This file must NOT be imported by client components.
 * Use only in API route handlers (renderToBuffer) or server components.
 *
 * @react-pdf/renderer uses its own layout engine — no HTML/Tailwind here.
 */

import { Document, Page, View, Text, StyleSheet, Font } from "@react-pdf/renderer"
import type { InvoiceDetail } from "@/features/invoices/queries/invoice.queries"

// ─── Styles ───────────────────────────────────────────────────────

const C = {
  navy: "#0f172a",
  indigo: "#4f46e5",
  gray: "#64748b",
  grayLt: "#f8fafc",
  grayBdr: "#e2e8f0",
  green: "#16a34a",
  red: "#dc2626",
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

  // Header
  headerRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 20 },
  bizName: { fontSize: 18, fontFamily: "Helvetica-Bold", color: C.navy, marginBottom: 3 },
  bizMeta: { fontSize: 8, color: C.gray, lineHeight: 1.5 },
  invoiceTitle: { fontSize: 28, fontFamily: "Helvetica-Bold", color: C.navy, textAlign: "right" },
  invoiceNum: {
    fontSize: 13,
    fontFamily: "Helvetica-Bold",
    color: C.indigo,
    textAlign: "right",
    marginTop: 2,
  },
  metaLabel: { fontFamily: "Helvetica-Bold", color: C.navy },
  metaVal: { color: C.gray },
  metaRight: { fontSize: 8, color: C.gray, textAlign: "right", lineHeight: 1.7, marginTop: 6 },

  divider: { borderBottomWidth: 2, borderBottomColor: "#e0e7ff", marginBottom: 18 },

  // Bill-to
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

  // Table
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

  // Totals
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

  // Payment box
  payBox: {
    backgroundColor: C.grayLt,
    borderWidth: 1,
    borderColor: C.grayBdr,
    borderRadius: 4,
    padding: 12,
    marginBottom: 14,
  },
  payLabel: {
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    color: C.gray,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    marginBottom: 6,
  },
  payGrid: { flexDirection: "row", flexWrap: "wrap" },
  payKey: { width: 80, fontSize: 8, color: C.gray, marginBottom: 3 },
  payVal: { width: 110, fontSize: 8, color: C.black, marginBottom: 3 },
  payText: { fontSize: 8, color: C.black, lineHeight: 1.5 },

  // Notes + footer
  notesBox: { marginBottom: 14 },
  notesText: { fontSize: 9, color: C.gray, lineHeight: 1.5 },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
    color: C.gray,
    borderTopWidth: 1,
    borderTopColor: C.grayBdr,
    paddingTop: 8,
    marginTop: "auto",
  },

  // Watermark
  watermarkWrap: { alignItems: "center", marginBottom: 14 },
  watermarkPaid: {
    borderWidth: 3,
    borderColor: C.green,
    color: C.green,
    fontSize: 20,
    fontFamily: "Helvetica-Bold",
    letterSpacing: 4,
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  watermarkVoid: {
    borderWidth: 3,
    borderColor: C.gray,
    color: C.gray,
    fontSize: 20,
    fontFamily: "Helvetica-Bold",
    letterSpacing: 4,
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
})

// ─── Sub-components ───────────────────────────────────────────────

function TotalsRow({
  label,
  value,
  bold,
  large,
  green,
  thick,
  topLine,
}: {
  label: string
  value: string
  bold?: boolean
  large?: boolean
  green?: boolean
  thick?: boolean
  topLine?: boolean
}) {
  const labelStyle = [s.totalsLabel, bold ? s.totalsBold : undefined].filter(Boolean)
  const valueStyle = [
    s.totalsValue,
    bold ? s.totalsBold : undefined,
    large ? s.totalsLarge : undefined,
    green ? s.totalsGreen : undefined,
  ].filter(Boolean)
  return (
    <>
      {topLine && <View style={thick ? s.totalsDividerThick : s.totalsDivider} />}
      <View style={s.totalsRow}>
        <Text style={labelStyle as any}>{label}</Text>
        <Text style={valueStyle as any}>{value}</Text>
      </View>
    </>
  )
}

function fmt(n: number): string {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(n)
}

// ─── Main document ────────────────────────────────────────────────

export function InvoiceDocument({ invoice }: { invoice: InvoiceDetail }) {
  const biz = invoice.businessSnapshot
  const isVoid = invoice.status === "VOID"
  const isPaid = invoice.status === "PAID"
  const isOverdue =
    invoice.dueDate &&
    new Date(invoice.dueDate) < new Date() &&
    invoice.status !== "PAID" &&
    invoice.status !== "VOID"

  const showPaymentDetails =
    biz && (biz.bankName || biz.bankAccountNumber || biz.paymentInstructions) && !isPaid && !isVoid

  return (
    <Document
      title={`Invoice ${invoice.invoiceNumber}`}
      author={biz?.name ?? "My Bakery"}
      subject={`Invoice for ${invoice.customerName}`}
      creator="BakeryOS"
    >
      <Page size="A4" style={s.page}>
        {/* ── Header ──────────────────────────────────── */}
        <View style={s.headerRow}>
          {/* Business info */}
          <View>
            <Text style={s.bizName}>{biz?.name ?? "My Bakery"}</Text>
            <View>
              {biz?.addressLine1 && <Text style={s.bizMeta}>{biz.addressLine1}</Text>}
              {biz?.addressLine2 && <Text style={s.bizMeta}>{biz.addressLine2}</Text>}
              {(biz?.city || biz?.postcode) && (
                <Text style={s.bizMeta}>
                  {[biz.city, biz.county, biz.postcode].filter(Boolean).join(", ")}
                </Text>
              )}
              {biz?.phone && <Text style={s.bizMeta}>{biz.phone}</Text>}
              {biz?.email && <Text style={s.bizMeta}>{biz.email}</Text>}
              {biz?.website && <Text style={s.bizMeta}>{biz.website}</Text>}
            </View>
          </View>

          {/* Invoice identity */}
          <View>
            <Text style={[s.invoiceTitle, isVoid ? { color: C.gray } : {}] as any}>INVOICE</Text>
            <Text style={s.invoiceNum}>{invoice.invoiceNumber}</Text>
            <View style={s.metaRight}>
              <Text>
                <Text style={s.metaLabel}>Issued: </Text>
                <Text style={s.metaVal}>
                  {new Date(invoice.issuedAt).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </Text>
              </Text>
              {invoice.dueDate && (
                <Text style={isOverdue ? { color: C.red } : {}}>
                  <Text style={[s.metaLabel, isOverdue ? { color: C.red } : {}] as any}>Due: </Text>
                  {new Date(invoice.dueDate).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </Text>
              )}
              <Text>
                <Text style={s.metaLabel}>Order: </Text>
                <Text style={s.metaVal}>{invoice.orderNumber}</Text>
              </Text>
            </View>
          </View>
        </View>

        <View style={s.divider} />

        {/* ── Bill To ─────────────────────────────────── */}
        <View style={s.billToBlock}>
          <Text style={s.sectionLabel}>Bill To</Text>
          <Text style={s.billName}>{invoice.customerName}</Text>
          {invoice.customerEmail && <Text style={s.billMeta}>{invoice.customerEmail}</Text>}
          {invoice.customerPhone && <Text style={s.billMeta}>{invoice.customerPhone}</Text>}
        </View>

        {/* ── Items table ──────────────────────────────── */}
        <View style={s.tableHeader}>
          <Text style={[s.tableHeaderText, s.descCol] as any}>Description</Text>
          <Text style={[s.tableHeaderText, s.qtyCol] as any}>Qty</Text>
          <Text style={[s.tableHeaderText, s.priceCol] as any}>Unit price</Text>
          <Text style={[s.tableHeaderText, s.totalCol] as any}>Total</Text>
        </View>

        {invoice.items.map((item, i) => (
          <View key={item.id} style={[s.tableRow, i % 2 === 1 ? s.tableRowAlt : {}] as any}>
            <Text style={s.descCol}>{item.description}</Text>
            <Text style={s.qtyCol}>{item.quantity}</Text>
            <Text style={s.priceCol}>{fmt(item.unitPrice)}</Text>
            <Text style={s.totalCol}>{fmt(item.lineTotal)}</Text>
          </View>
        ))}

        {/* ── Totals ──────────────────────────────────── */}
        <View style={s.totalsBlock}>
          <View style={s.totalsInner}>
            <TotalsRow label="Subtotal" value={fmt(invoice.subtotal)} />

            {invoice.deliveryFee > 0 && (
              <TotalsRow label="Delivery" value={fmt(invoice.deliveryFee)} />
            )}

            {invoice.discountAmount > 0 && (
              <TotalsRow
                label={
                  invoice.discountType === "PERCENTAGE"
                    ? `Discount (${invoice.discountValue}%)`
                    : "Discount"
                }
                value={`−${fmt(invoice.discountAmount)}`}
                green
              />
            )}

            {invoice.taxRate > 0 && (
              <TotalsRow
                label={`${invoice.taxLabel} (${invoice.taxRate}%)`}
                value={fmt(invoice.taxAmount)}
              />
            )}

            <TotalsRow label="Total" value={fmt(invoice.totalAmount)} bold topLine />

            {invoice.amountPaid > 0 && (
              <TotalsRow label="Amount paid" value={`−${fmt(invoice.amountPaid)}`} green />
            )}

            <TotalsRow
              label="Balance due"
              value={fmt(invoice.balanceDue)}
              bold
              large
              green={invoice.balanceDue === 0}
              topLine
              thick
            />
          </View>
        </View>

        {/* ── Watermarks ──────────────────────────────── */}
        {isPaid && (
          <View style={s.watermarkWrap}>
            <Text style={s.watermarkPaid}>PAID</Text>
          </View>
        )}
        {isVoid && (
          <View style={s.watermarkWrap}>
            <Text style={s.watermarkVoid}>VOID</Text>
          </View>
        )}

        {/* ── Payment details ──────────────────────────── */}
        {showPaymentDetails && (
          <View style={s.payBox}>
            <Text style={s.payLabel}>Payment Details</Text>
            {biz.paymentInstructions ? (
              <Text style={s.payText}>{biz.paymentInstructions}</Text>
            ) : (
              <View style={s.payGrid}>
                {biz.bankName && (
                  <>
                    <Text style={s.payKey}>Bank:</Text>
                    <Text style={s.payVal}>{biz.bankName}</Text>
                  </>
                )}
                {biz.bankAccountName && (
                  <>
                    <Text style={s.payKey}>Account name:</Text>
                    <Text style={s.payVal}>{biz.bankAccountName}</Text>
                  </>
                )}
                {biz.bankSortCode && (
                  <>
                    <Text style={s.payKey}>Sort code:</Text>
                    <Text style={s.payVal}>{biz.bankSortCode}</Text>
                  </>
                )}
                {biz.bankAccountNumber && (
                  <>
                    <Text style={s.payKey}>Account no:</Text>
                    <Text style={s.payVal}>{biz.bankAccountNumber}</Text>
                  </>
                )}
                {biz.bankIban && (
                  <>
                    <Text style={s.payKey}>IBAN:</Text>
                    <Text style={s.payVal}>{biz.bankIban}</Text>
                  </>
                )}
              </View>
            )}
          </View>
        )}

        {/* ── Notes ───────────────────────────────────── */}
        {invoice.notes && (
          <View style={s.notesBox}>
            <Text style={s.sectionLabel}>Notes</Text>
            <Text style={s.notesText}>{invoice.notes}</Text>
          </View>
        )}

        {/* ── Footer ──────────────────────────────────── */}
        <View style={s.footer} fixed>
          <Text>Thank you for your business.</Text>
          <Text>{biz?.vatNumber ? `VAT Reg: ${biz.vatNumber}` : ""}</Text>
        </View>
      </Page>
    </Document>
  )
}
