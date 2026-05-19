/**
 * PrintableInvoice — pure HTML/CSS invoice layout.
 * Used in:
 *  - /print/invoices/[id]   (standalone printable page)
 *  - /invoices/[id]         (inline preview)
 *
 * No client directives — server component safe.
 */

import Image from "next/image"
import { formatDate, formatDateTime } from "@/lib/utils/dates"
import { formatCurrency } from "@/lib/utils/currency"
import type { InvoiceDetail, BusinessSnapshot } from "@/features/invoices/queries/invoice.queries"

interface PrintableInvoiceProps {
  invoice: InvoiceDetail
}

function BizAddress({ biz }: { biz: BusinessSnapshot }) {
  return (
    <div className="mt-1 text-xs leading-relaxed text-gray-500">
      {biz.addressLine1 && <div>{biz.addressLine1}</div>}
      {biz.addressLine2 && <div>{biz.addressLine2}</div>}
      {(biz.city || biz.county || biz.postcode) && (
        <div>{[biz.city, biz.county, biz.postcode].filter(Boolean).join(", ")}</div>
      )}
      {biz.phone && <div>{biz.phone}</div>}
      {biz.email && <div>{biz.email}</div>}
      {biz.website && <div>{biz.website}</div>}
    </div>
  )
}

export function PrintableInvoice({ invoice }: PrintableInvoiceProps) {
  const biz = invoice.businessSnapshot
  const isVoid = invoice.status === "VOID"
  const isPaid = invoice.status === "PAID"

  return (
    <div
      className="bg-white font-sans text-gray-900"
      style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}
    >
      <div className="mx-auto max-w-3xl p-10">
        {/* ── Header ──────────────────────────────────────────────── */}
        <div className="mb-8 flex items-start justify-between">
          {/* Left: Business branding */}
          <div>
            {biz?.logoUrl ? (
              <Image
                src={biz.logoUrl}
                alt={biz?.name ?? ""}
                width={140}
                height={56}
                className="mb-2 object-contain"
                unoptimized
              />
            ) : (
              <div className="mb-1 text-xl font-bold text-gray-900">{biz?.name ?? "My Bakery"}</div>
            )}
            {biz && <BizAddress biz={biz} />}
          </div>

          {/* Right: Invoice identity */}
          <div className="text-right">
            <div
              className={`mb-1 text-3xl font-bold tracking-tight ${isVoid ? "text-gray-400 line-through" : "text-gray-900"}`}
            >
              INVOICE
            </div>
            <div className="text-lg font-semibold text-indigo-700">{invoice.invoiceNumber}</div>
            <div className="mt-2 space-y-0.5 text-xs text-gray-500">
              <div>
                <span className="font-medium text-gray-700">Issued:</span>{" "}
                {formatDate(new Date(invoice.issuedAt))}
              </div>
              {invoice.dueDate && (
                <div>
                  <span
                    className={`font-medium ${
                      !isPaid && new Date(invoice.dueDate) < new Date()
                        ? "text-red-600"
                        : "text-gray-700"
                    }`}
                  >
                    Due:
                  </span>{" "}
                  <span
                    className={
                      !isPaid && new Date(invoice.dueDate) < new Date()
                        ? "font-medium text-red-600"
                        : ""
                    }
                  >
                    {formatDate(new Date(invoice.dueDate))}
                  </span>
                </div>
              )}
              <div>
                <span className="font-medium text-gray-700">Order:</span> {invoice.orderNumber}
              </div>
            </div>
          </div>
        </div>

        {/* ── Divider ─────────────────────────────────────────────── */}
        <div className="mb-6 border-t-2 border-indigo-100" />

        {/* ── Bill To ─────────────────────────────────────────────── */}
        <div className="mb-8">
          <div className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-gray-400">
            Bill To
          </div>
          <div className="font-semibold text-gray-900">{invoice.customerName}</div>
          {invoice.customerEmail && (
            <div className="text-sm text-gray-500">{invoice.customerEmail}</div>
          )}
          {invoice.customerPhone && (
            <div className="text-sm text-gray-500">{invoice.customerPhone}</div>
          )}
        </div>

        {/* ── Line items table ─────────────────────────────────────── */}
        <table className="mb-6 w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 text-[10px] uppercase tracking-widest text-gray-400">
              <th className="w-full pb-2 text-left font-semibold">Description</th>
              <th className="whitespace-nowrap px-4 pb-2 text-center font-semibold">Qty</th>
              <th className="whitespace-nowrap px-4 pb-2 text-right font-semibold">Unit price</th>
              <th className="whitespace-nowrap pb-2 text-right font-semibold">Total</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items.map((item, i) => (
              <tr key={item.id} className={i % 2 === 1 ? "bg-gray-50" : ""}>
                <td className="py-2.5 pr-4 align-top leading-snug text-gray-800">
                  {item.description}
                </td>
                <td className="px-4 py-2.5 text-center align-top text-gray-700">{item.quantity}</td>
                <td className="whitespace-nowrap px-4 py-2.5 text-right align-top text-gray-700">
                  {formatCurrency(item.unitPrice)}
                </td>
                <td className="whitespace-nowrap py-2.5 text-right align-top font-medium text-gray-900">
                  {formatCurrency(item.lineTotal)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* ── Totals ──────────────────────────────────────────────── */}
        <div className="mb-8 flex justify-end">
          <div className="w-64 space-y-1.5 text-sm">
            <TotalsRow label="Subtotal" value={formatCurrency(invoice.subtotal)} />

            {invoice.deliveryFee > 0 && (
              <TotalsRow label="Delivery" value={formatCurrency(invoice.deliveryFee)} />
            )}

            {invoice.discountAmount > 0 && (
              <TotalsRow
                label={
                  invoice.discountType === "PERCENTAGE"
                    ? `Discount (${invoice.discountValue}%)`
                    : "Discount"
                }
                value={`−${formatCurrency(invoice.discountAmount)}`}
                className="text-emerald-700"
              />
            )}

            {invoice.taxRate > 0 && (
              <TotalsRow
                label={`${invoice.taxLabel} (${invoice.taxRate}%)`}
                value={formatCurrency(invoice.taxAmount)}
              />
            )}

            <div className="border-t border-gray-200 pt-1.5">
              <TotalsRow label="Total" value={formatCurrency(invoice.totalAmount)} bold />
            </div>

            {invoice.amountPaid > 0 && (
              <TotalsRow
                label="Amount paid"
                value={`−${formatCurrency(invoice.amountPaid)}`}
                className="text-emerald-700"
              />
            )}

            <div className="border-t-2 border-gray-900 pt-1.5">
              <TotalsRow
                label="Balance due"
                value={formatCurrency(invoice.balanceDue)}
                bold
                large
                className={invoice.balanceDue === 0 ? "text-emerald-700" : ""}
              />
            </div>
          </div>
        </div>

        {/* ── PAID watermark ───────────────────────────────────────── */}
        {isPaid && (
          <div className="mb-6 flex justify-center">
            <div className="rotate-[-8deg] rounded border-4 border-emerald-500 px-6 py-2 text-2xl font-black tracking-widest text-emerald-500 opacity-70">
              PAID
            </div>
          </div>
        )}
        {isVoid && (
          <div className="mb-6 flex justify-center">
            <div className="rotate-[-8deg] rounded border-4 border-gray-400 px-6 py-2 text-2xl font-black tracking-widest text-gray-400 opacity-60">
              VOID
            </div>
          </div>
        )}

        {/* ── Payment details ──────────────────────────────────────── */}
        {biz &&
          (biz.bankName || biz.bankAccountNumber || biz.paymentInstructions) &&
          invoice.status !== "PAID" &&
          invoice.status !== "VOID" && (
            <div className="mb-6 rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm">
              <div className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-gray-400">
                Payment Details
              </div>
              {biz.paymentInstructions ? (
                <p className="whitespace-pre-line text-xs text-gray-700">
                  {biz.paymentInstructions}
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-xs text-gray-700">
                  {biz.bankName && (
                    <>
                      <span className="text-gray-400">Bank:</span>
                      <span>{biz.bankName}</span>
                    </>
                  )}
                  {biz.bankAccountName && (
                    <>
                      <span className="text-gray-400">Account name:</span>
                      <span>{biz.bankAccountName}</span>
                    </>
                  )}
                  {biz.bankSortCode && (
                    <>
                      <span className="text-gray-400">Sort code:</span>
                      <span>{biz.bankSortCode}</span>
                    </>
                  )}
                  {biz.bankAccountNumber && (
                    <>
                      <span className="text-gray-400">Account no:</span>
                      <span>{biz.bankAccountNumber}</span>
                    </>
                  )}
                  {biz.bankIban && (
                    <>
                      <span className="text-gray-400">IBAN:</span>
                      <span>{biz.bankIban}</span>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

        {/* ── Notes ───────────────────────────────────────────────── */}
        {invoice.notes && (
          <div className="mb-6 text-sm">
            <div className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-gray-400">
              Notes
            </div>
            <p className="whitespace-pre-line text-gray-700">{invoice.notes}</p>
          </div>
        )}

        {/* ── Footer ──────────────────────────────────────────────── */}
        <div className="flex justify-between border-t border-gray-100 pt-4 text-[11px] text-gray-400">
          <span>Thank you for your business.</span>
          <span>{biz?.vatNumber && `VAT Reg: ${biz.vatNumber}`}</span>
        </div>
      </div>
    </div>
  )
}

// ─── Helper: TotalsRow ────────────────────────────────────────────

function TotalsRow({
  label,
  value,
  bold,
  large,
  className,
}: {
  label: string
  value: string
  bold?: boolean
  large?: boolean
  className?: string
}) {
  return (
    <div
      className={`flex justify-between ${bold ? "font-semibold" : ""} ${large ? "text-base" : ""} ${className ?? ""}`}
    >
      <span className={bold ? "text-gray-900" : "text-gray-500"}>{label}</span>
      <span>{value}</span>
    </div>
  )
}
