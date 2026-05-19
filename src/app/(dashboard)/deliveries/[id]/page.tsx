import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ChevronLeft, Pencil, MapPin, User, Truck, Clock, AlertTriangle } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { requireAuth } from "@/lib/auth/session"
import { can } from "@/lib/permissions/can"
import { formatCurrency } from "@/lib/utils/currency"
import { formatDate, formatDateTime } from "@/lib/utils/dates"
import { getDelivery } from "@/features/deliveries/queries/delivery.queries"
import { DeliveryStatusBadge } from "@/features/deliveries/components/DeliveryStatusBadge"
import { DeliveryStatusUpdate } from "@/features/deliveries/components/DeliveryStatusUpdate"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const delivery = await getDelivery(id)
  return { title: delivery ? `Delivery — ${delivery.orderNumber}` : "Delivery" }
}

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function DeliveryDetailPage({ params }: PageProps) {
  const { id } = await params
  const user = await requireAuth()
  const isAdmin = user.role === "ADMIN"
  const canSeePnL = can(user, "read", "pricing")

  const delivery = await getDelivery(id)
  if (!delivery) notFound()

  const isPickup = delivery.type === "PICKUP"
  const hasAddress = delivery.address !== null

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* ── Breadcrumb + header ──────────────────────────────────── */}
      <div>
        <Link
          href="/deliveries"
          className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          Deliveries
        </Link>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">{delivery.orderNumber}</h1>
              <DeliveryStatusBadge status={delivery.status} />
              <Badge variant="outline" className="text-xs">
                {isPickup ? "Pickup" : "Delivery"}
              </Badge>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              <Link href={`/customers/${delivery.customerId}`} className="hover:underline">
                {delivery.customerName}
              </Link>
              {delivery.driverName && <span> · Driver: {delivery.driverName}</span>}
            </p>
          </div>

          <div className="flex shrink-0 gap-2">
            <DeliveryStatusUpdate
              deliveryId={delivery.id}
              currentStatus={delivery.status}
              isAdmin={isAdmin}
            />
            <Button variant="outline" size="sm" asChild>
              <Link href={`/deliveries/${id}/edit`}>
                <Pencil className="mr-2 h-4 w-4" />
                Edit
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* ── KPI row ──────────────────────────────────────────────── */}
      <div className={`grid gap-4 sm:grid-cols-${canSeePnL ? "3" : "2"}`}>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Customer charge
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{formatCurrency(delivery.deliveryFee)}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Scheduled</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mt-1 text-2xl text-sm font-bold leading-tight">
              {delivery.scheduledAt ? formatDateTime(delivery.scheduledAt) : "—"}
            </p>
          </CardContent>
        </Card>

        {canSeePnL && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Profit / Loss
              </CardTitle>
            </CardHeader>
            <CardContent>
              {delivery.profitLoss !== null ? (
                <p
                  className={`text-2xl font-bold ${delivery.profitLoss >= 0 ? "text-emerald-600" : "text-destructive"}`}
                >
                  {delivery.profitLoss >= 0 ? "+" : ""}
                  {formatCurrency(delivery.profitLoss)}
                </p>
              ) : (
                <p className="text-2xl font-bold text-muted-foreground">—</p>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* ── Address + customer ───────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2">
        {/* Delivery address */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <MapPin className="h-4 w-4" />
              {isPickup ? "Pickup location" : "Delivery address"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isPickup ? (
              <p className="text-sm text-muted-foreground">Customer will collect from bakery.</p>
            ) : hasAddress ? (
              <div className="space-y-1">
                <p className="text-sm font-medium">{delivery.address!.label}</p>
                <address className="text-sm not-italic leading-relaxed text-muted-foreground">
                  {delivery.address!.line1}
                  {delivery.address!.line2 && (
                    <>
                      <br />
                      {delivery.address!.line2}
                    </>
                  )}
                  <br />
                  {delivery.address!.city}
                  {delivery.address!.county && `, ${delivery.address!.county}`}
                  <br />
                  {delivery.address!.postcode}
                  <br />
                  {delivery.address!.country}
                </address>
                {delivery.distanceKm !== null && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    {delivery.distanceKm.toFixed(1)} km from bakery
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No address set.</p>
            )}
          </CardContent>
        </Card>

        {/* Driver + schedule */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Truck className="h-4 w-4" />
              Driver &amp; schedule
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 shrink-0 text-muted-foreground" />
              <span>{delivery.driverName ?? "Unassigned"}</span>
            </div>
            {delivery.scheduledAt && (
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span>{formatDateTime(delivery.scheduledAt)}</span>
              </div>
            )}
            {delivery.deliveredAt && (
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span>Delivered {formatDateTime(delivery.deliveredAt)}</span>
              </div>
            )}
            {delivery.driverNotes && (
              <div className="border-t pt-1">
                <p className="mb-1 text-xs font-medium text-muted-foreground">Driver notes</p>
                <p className="whitespace-pre-wrap text-sm">{delivery.driverNotes}</p>
              </div>
            )}
            {delivery.customerNotes && (
              <div className="border-t pt-1">
                <p className="mb-1 text-xs font-medium text-muted-foreground">Customer notes</p>
                <p className="whitespace-pre-wrap text-sm">{delivery.customerNotes}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Failure reason ───────────────────────────────────────── */}
      {delivery.status === "FAILED" && delivery.failureReason && (
        <Card className="border-destructive/30">
          <CardContent className="flex items-start gap-3 py-4">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
            <div>
              <p className="text-sm font-medium text-destructive">Delivery failed</p>
              <p className="mt-1 text-sm text-muted-foreground">{delivery.failureReason}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Pricing breakdown ────────────────────────────────────── */}
      {!isPickup && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Pricing breakdown</CardTitle>
            <CardDescription>
              {delivery.pricingMode === "FLAT" && "Flat fee pricing"}
              {delivery.pricingMode === "DISTANCE" && "Distance-based pricing"}
              {delivery.pricingMode === "ZONE" &&
                `Zone-based pricing${delivery.zoneName ? ` — ${delivery.zoneName}` : ""}`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="max-w-sm space-y-2 text-sm">
              {/* Base charge */}
              {delivery.pricingMode === "DISTANCE" && (
                <>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Base fee</span>
                    <span>
                      {delivery.baseFeeUsed !== null ? formatCurrency(delivery.baseFeeUsed) : "—"}
                    </span>
                  </div>
                  {delivery.distanceKm !== null && delivery.ratePerKmUsed !== null && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        Distance ({delivery.distanceKm.toFixed(1)} km × ₹{delivery.ratePerKmUsed}
                        /km)
                      </span>
                      <span>{formatCurrency(delivery.distanceKm * delivery.ratePerKmUsed)}</span>
                    </div>
                  )}
                </>
              )}

              {delivery.pricingMode === "ZONE" && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Zone flat fee</span>
                  <span>
                    {delivery.zoneFlatFee !== null ? formatCurrency(delivery.zoneFlatFee) : "—"}
                  </span>
                </div>
              )}

              {delivery.pricingMode === "FLAT" && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Flat fee</span>
                  <span>{formatCurrency(delivery.deliveryFee)}</span>
                </div>
              )}

              {/* Surcharges */}
              {delivery.fuelSurcharge !== null && delivery.fuelSurcharge > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Fuel surcharge</span>
                  <span>{formatCurrency(delivery.fuelSurcharge)}</span>
                </div>
              )}
              {delivery.urgentFee !== null && delivery.urgentFee > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Urgent fee</span>
                  <span>{formatCurrency(delivery.urgentFee)}</span>
                </div>
              )}
              {delivery.nightFee !== null && delivery.nightFee > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Night fee</span>
                  <span>{formatCurrency(delivery.nightFee)}</span>
                </div>
              )}

              <Separator />
              <div className="flex justify-between font-semibold">
                <span>Customer charge</span>
                <span>{formatCurrency(delivery.deliveryFee)}</span>
              </div>

              {/* Internal cost + P&L (admin only) */}
              {canSeePnL && delivery.internalCost !== null && (
                <>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Internal cost</span>
                    <span>{formatCurrency(delivery.internalCost)}</span>
                  </div>
                  {delivery.profitLoss !== null && (
                    <div
                      className={`flex justify-between font-semibold ${
                        delivery.profitLoss >= 0 ? "text-emerald-600" : "text-destructive"
                      }`}
                    >
                      <span>{delivery.profitLoss >= 0 ? "Profit" : "Loss"}</span>
                      <span>
                        {delivery.profitLoss >= 0 ? "+" : ""}
                        {formatCurrency(Math.abs(delivery.profitLoss))}
                      </span>
                    </div>
                  )}
                </>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Linked order ─────────────────────────────────────────── */}
      <Card>
        <CardContent className="flex items-center justify-between py-4 text-sm">
          <div className="text-muted-foreground">
            Linked order:{" "}
            <Link
              href={`/orders/${delivery.orderId}`}
              className="font-medium text-foreground hover:underline"
            >
              {delivery.orderNumber}
            </Link>
          </div>
          <div className="text-xs text-muted-foreground">
            Created {formatDate(delivery.createdAt)} · Updated {formatDate(delivery.updatedAt)}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
