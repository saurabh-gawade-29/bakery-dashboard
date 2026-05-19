/**
 * PrintableQuotation — pure HTML/CSS quotation layout.
 * Used in:
 *  - /print/orders/[id]/quotation   (standalone printable page)
 *  - /orders/[id]                   (inline "view quote" preview)
 *
 * No client directives — server component safe.
 */

import Image from "next/image"
import { formatDate } from "@/lib/utils/dates"
import { formatCurrency } from "@/lib/utils/currency"
import { computeInvoiceTotals } from "@/features/invoices/lib/invoice.calculations"
import type { OrderDetail } from "@/server/repositories/order.repository"
import type { BusinessSnapshot } from "@/features/invoices/queries/invoice.queries"

interface PrintableQuotationProps {
  order: OrderDetail
  business: BusinessSnapshot | null
  validDays?: number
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

export function PrintableQuotation({ order, business, validDays = 30 }: PrintableQuotationProps) {
  // Build line items from order
  const lineItems = order.items.map((item) => {
    const description = [
      item.productNameSnapshot ?? item.recipeNameSnapshot ?? item.customDescription ?? "Item",
      item.variantLabelSnapshot ? `(${item.variantLabelSnapshot})` : null,
      item.cakeMessage ? `— Message: "${item.cakeMessage}"` : null,
      item.notes ? `Note: ${item.notes}` : null,
    ]
      .filter(Boolean)
      .join(" ")
    return {
      description,
      quantity: item.quantity,
      unitPrice: item.effectiveUnitPrice,
    }
  })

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
    <div
      className="bg-white font-sans text-gray-900"
      style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}
    >
      <div className="mx-auto max-w-3xl p-10">
        {/* ── Header ──────────────────────────────────────────────── */}
        <div className="mb-8 flex items-start justify-between">
          <div>
            {business?.logoUrl ? (
              <Image
                src={business.logoUrl}
                alt={business?.name ?? ""}
                width={140}
                height={56}
                className="mb-2 object-contain"
                unoptimized
              />
            ) : (
              <div className="mb-1 text-xl font-bold text-gray-900">
                {business?.name ?? "My Bakery"}
              </div>
            )}
            {business && <BizAddress biz={business} />}
          </div>

          <div className="text-right">
            <div className="mb-1 text-3xl font-bold tracking-tight text-gray-900">QUOTATION</div>
            <div className="mt-2 space-y-0.5 text-xs text-gray-500">
              <div>
                <span className="font-medium text-gray-700">Ref:</span> {order.orderNumber}
              </div>
              <div>
                <span className="font-medium text-gray-700">Date:</span> {formatDate(today)}
              </div>
              <div>
                <span className="font-medium text-gray-700">Valid until:</span>{" "}
                {formatDate(validUntil)}
              </div>
              {order.eventDate && (
                <div>
                  <span className="font-medium text-gray-700">Event date:</span>{" "}
                  {formatDate(new Date(order.eventDate))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mb-6 border-t-2 border-indigo-100" />

        {/* ── Prepared For ────────────────────────────────────────── */}
        <div className="mb-8">
          <div className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-gray-400">
            Prepared For
          </div>
          <div className="font-semibold text-gray-900">{order.customerName}</div>
          {order.customerEmail && (
            <div className="text-sm text-gray-500">{order.customerEmail}</div>
          )}
          {order.customerPhone && (
            <div className="text-sm text-gray-500">{order.customerPhone}</div>
          )}
        </div>

        {/* ── Line items ───────────────────────────────────────────── */}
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
            {lineItems.map((item, i) => (
              <tr key={i} className={i % 2 === 1 ? "bg-gray-50" : ""}>
                <td className="py-2.5 pr-4 align-top leading-snug text-gray-800">
                  {item.description}
                </td>
                <td className="px-4 py-2.5 text-center align-top text-gray-700">{item.quantity}</td>
                <td className="whitespace-nowrap px-4 py-2.5 text-right align-top text-gray-700">
                  {formatCurrency(item.unitPrice)}
                </td>
                <td className="whitespace-nowrap py-2.5 text-right align-top font-medium text-gray-900">
                  {formatCurrency(item.quantity * item.unitPrice)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* ── Totals ──────────────────────────────────────────────── */}
        <div className="mb-8 flex justify-end">
          <div className="w-64 space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Subtotal</span>
              <span>{formatCurrency(totals.subtotal)}</span>
            </div>

            {(order.deliveryFee ?? 0) > 0 && (
              <div className="flex justify-between">
                <span className="text-gray-500">Delivery</span>
                <span>{formatCurrency(order.deliveryFee!)}</span>
              </div>
            )}

            {totals.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>
                  {order.discountType === "PERCENTAGE"
                    ? `Discount (${order.discountValue}%)`
                    : "Discount"}
                </span>
                <span>−{formatCurrency(totals.discountAmount)}</span>
              </div>
            )}

            {(order.taxRate ?? 0) > 0 && (
              <div className="flex justify-between">
                <span className="text-gray-500">VAT ({order.taxRate}%)</span>
                <span>{formatCurrency(totals.taxAmount)}</span>
              </div>
            )}

            <div className="flex justify-between border-t-2 border-gray-900 pt-1.5 text-base font-bold">
              <span>Estimated total</span>
              <span>{formatCurrency(totals.totalAmount)}</span>
            </div>

            {order.depositAmount > 0 && (
              <div className="flex justify-between text-sm text-gray-500">
                <span>Deposit required</span>
                <span>{formatCurrency(order.depositAmount)}</span>
              </div>
            )}
          </div>
        </div>

        {/* ── Customer notes ───────────────────────────────────────── */}
        {order.customerNotes && (
          <div className="mb-6 text-sm">
            <div className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-gray-400">
              Notes
            </div>
            <p className="whitespace-pre-line text-gray-700">{order.customerNotes}</p>
          </div>
        )}

        {/* ── Terms ───────────────────────────────────────────────── */}
        <div className="mb-6 rounded-lg border border-gray-200 bg-gray-50 p-4 text-xs text-gray-600">
          <div className="mb-1 font-semibold text-gray-700">Terms &amp; Conditions</div>
          <ul className="list-inside list-disc space-y-0.5">
            <li>This quotation is valid for {validDays} days from the date of issue.</li>
            <li>Prices are estimates and subject to confirmation on order.</li>
            {order.depositAmount > 0 && (
              <li>
                A deposit of {formatCurrency(order.depositAmount)} is required to confirm this
                order.
              </li>
            )}
            <li>Full payment is due before collection or delivery unless otherwise agreed.</li>
          </ul>
        </div>

        {/* ── Footer ──────────────────────────────────────────────── */}
        <div className="flex justify-between border-t border-gray-100 pt-4 text-[11px] text-gray-400">
          <span>Thank you for your enquiry.</span>
          <span>{business?.vatNumber && `VAT Reg: ${business.vatNumber}`}</span>
        </div>
      </div>
    </div>
  )
}
