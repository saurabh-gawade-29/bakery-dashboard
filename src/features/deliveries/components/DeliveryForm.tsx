"use client"

import { useForm, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  createDeliveryAction,
  updateDeliveryAction,
} from "@/features/deliveries/actions/delivery.actions"
import {
  DeliveryFormSchema,
  type DeliveryFormValues,
} from "@/features/deliveries/schemas/delivery.schema"
import {
  computeDeliveryCharge,
  computeInternalDeliveryCost,
  computeDeliveryProfitLoss,
  isNightHour,
  type DeliveryPricingMode,
} from "@/features/deliveries/lib/delivery.calculations"
import { formatCurrency } from "@/lib/utils/currency"
import type {
  DeliveryDetail,
  DeliveryZoneRow,
  DeliverySettings,
  OrderWithoutDelivery,
  CustomerAddressOption,
} from "@/features/deliveries/queries/delivery.queries"
import type { StaffOption } from "@/features/orders/queries/order.queries"

interface DeliveryFormProps {
  mode: "create" | "edit"
  delivery?: DeliveryDetail
  orders: OrderWithoutDelivery[] // for create mode
  zones: DeliveryZoneRow[]
  staffOptions: StaffOption[]
  settings: DeliverySettings | null
  // For edit mode — pre-fetched from the delivery's order customer
  addressOptions?: CustomerAddressOption[]
}

export function DeliveryForm({
  mode,
  delivery,
  orders,
  zones,
  staffOptions,
  settings,
  addressOptions = [],
}: DeliveryFormProps) {
  const router = useRouter()
  const [isPending, setIsPending] = useState(false)
  const [addresses, setAddresses] = useState<CustomerAddressOption[]>(addressOptions)

  const defaultSettings = settings ?? {
    defaultDeliveryMode: "FLAT" as const,
    defaultFlatDeliveryFee: 0,
    distanceBaseFee: 0,
    distanceRatePerKm: 0,
    deliveryFuelSurcharge: 0,
    deliveryUrgentFee: 0,
    deliveryNightFee: 0,
    deliveryNightFeeStartHour: 20,
    deliveryNightFeeEndHour: 8,
    deliveryInternalCostPerKm: 0,
    bakeryAddressForGeo: null,
  }

  const {
    register,
    control,
    watch,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<DeliveryFormValues>({
    resolver: zodResolver(DeliveryFormSchema),
    defaultValues: delivery
      ? {
          orderId: delivery.orderId,
          type: delivery.type,
          pricingMode: delivery.pricingMode,
          addressId: delivery.addressId ?? null,
          distanceKm: delivery.distanceKm ?? undefined,
          baseFeeUsed: delivery.baseFeeUsed ?? undefined,
          ratePerKmUsed: delivery.ratePerKmUsed ?? undefined,
          zoneId: delivery.zoneId ?? null,
          deliveryFee: delivery.deliveryFee,
          fuelSurcharge: delivery.fuelSurcharge ?? undefined,
          urgentFee: delivery.urgentFee ?? undefined,
          nightFee: delivery.nightFee ?? undefined,
          internalCost: delivery.internalCost ?? undefined,
          scheduledAt: delivery.scheduledAt
            ? delivery.scheduledAt.slice(0, 16) // "YYYY-MM-DDTHH:mm"
            : null,
          driverStaffId: delivery.driverStaffId ?? null,
          driverNotes: delivery.driverNotes ?? null,
          customerNotes: delivery.customerNotes ?? null,
        }
      : {
          type: "DELIVERY",
          pricingMode: defaultSettings.defaultDeliveryMode,
          deliveryFee: defaultSettings.defaultFlatDeliveryFee,
          baseFeeUsed:
            defaultSettings.distanceBaseFee > 0 ? defaultSettings.distanceBaseFee : undefined,
          ratePerKmUsed:
            defaultSettings.distanceRatePerKm > 0 ? defaultSettings.distanceRatePerKm : undefined,
        },
  })

  const watchedType = watch("type")
  const watchedMode = watch("pricingMode") as DeliveryPricingMode
  const watchedZoneId = watch("zoneId")
  const watchedDistance = watch("distanceKm")
  const watchedBaseFee = watch("baseFeeUsed")
  const watchedRatePerKm = watch("ratePerKmUsed")
  const watchedFuel = watch("fuelSurcharge")
  const watchedUrgent = watch("urgentFee")
  const watchedNight = watch("nightFee")
  const watchedInternalCost = watch("internalCost")
  const watchedScheduledAt = watch("scheduledAt")
  const watchedManualFee = watch("deliveryFee")

  // Find selected zone's flatFee
  const selectedZone = zones.find((z) => z.id === watchedZoneId)

  // Live pricing preview (only for non-manual modes)
  const breakdown = computeDeliveryCharge({
    pricingMode: watchedMode,
    flatFee: watchedMode === "FLAT" ? Number(watchedManualFee ?? 0) : undefined,
    distanceKm: Number(watchedDistance ?? 0),
    baseFee: Number(watchedBaseFee ?? 0),
    ratePerKm: Number(watchedRatePerKm ?? 0),
    zoneFlatFee: selectedZone?.flatFee,
    fuelSurcharge: Number(watchedFuel ?? 0),
    urgentFee: Number(watchedUrgent ?? 0),
    nightFee: Number(watchedNight ?? 0),
  })

  // Auto-detect night fee
  const isNight = watchedScheduledAt
    ? isNightHour(
        new Date(watchedScheduledAt).getHours(),
        defaultSettings.deliveryNightFeeStartHour,
        defaultSettings.deliveryNightFeeEndHour
      )
    : false

  // Auto-fill internal cost from distance when distance changes
  useEffect(() => {
    if (
      watchedMode === "DISTANCE" &&
      watchedDistance &&
      defaultSettings.deliveryInternalCostPerKm > 0
    ) {
      const cost = computeInternalDeliveryCost({
        distanceKm: Number(watchedDistance),
        costPerKm: defaultSettings.deliveryInternalCostPerKm,
      })
      setValue("internalCost", cost)
    }
  }, [watchedDistance, watchedMode, defaultSettings.deliveryInternalCostPerKm, setValue])

  // Auto-sync deliveryFee from computed breakdown for DISTANCE and ZONE modes
  useEffect(() => {
    if (watchedMode !== "FLAT") {
      setValue("deliveryFee", breakdown.totalCustomerCharge)
    }
  }, [breakdown.totalCustomerCharge, watchedMode, setValue])

  const internalCostNum = Number(watchedInternalCost ?? 0)
  const effectiveFee =
    watchedMode === "FLAT" ? Number(watchedManualFee ?? 0) : breakdown.totalCustomerCharge
  const profitLoss =
    internalCostNum > 0 ? computeDeliveryProfitLoss(effectiveFee, internalCostNum) : null

  async function onSubmit(data: DeliveryFormValues) {
    setIsPending(true)
    try {
      const result =
        mode === "create"
          ? await createDeliveryAction(data)
          : await updateDeliveryAction(delivery!.id, data)

      if (result.success) {
        toast.success(mode === "create" ? "Delivery created" : "Delivery updated")
        router.push(`/deliveries/${result.data!.id}`)
      } else {
        toast.error(result.error)
      }
    } finally {
      setIsPending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* ── Order selection (create only) ────────────────────────── */}
      {mode === "create" && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Order</CardTitle>
            <CardDescription>Select the order this delivery is for.</CardDescription>
          </CardHeader>
          <CardContent>
            <select
              {...register("orderId")}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="">Select an order…</option>
              {orders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.orderNumber} — {o.customerName}
                  {o.eventDate ? ` (Event: ${o.eventDate.split("T")[0]})` : ""}
                </option>
              ))}
            </select>
            {errors.orderId && (
              <p className="mt-1 text-xs text-destructive">{errors.orderId.message}</p>
            )}
          </CardContent>
        </Card>
      )}

      {/* ── Delivery type ────────────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Delivery type</CardTitle>
        </CardHeader>
        <CardContent className="flex gap-3">
          {(["DELIVERY", "PICKUP"] as const).map((type) => {
            const active = watchedType === type
            return (
              <button
                key={type}
                type="button"
                onClick={() => setValue("type", type)}
                className={`flex-1 rounded-lg border-2 p-3 text-sm font-medium transition-colors ${
                  active
                    ? "border-primary bg-primary/5 text-primary"
                    : "border-border text-muted-foreground hover:border-muted-foreground"
                }`}
              >
                {type === "DELIVERY" ? "🚚 Delivery" : "🏪 Pickup"}
              </button>
            )
          })}
        </CardContent>
      </Card>

      {/* ── Pricing mode + calculation (delivery only) ───────────── */}
      {watchedType === "DELIVERY" && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Pricing</CardTitle>
            <CardDescription>Choose how the delivery charge is calculated.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Mode selector */}
            <div className="flex gap-2">
              {(
                [
                  ["FLAT", "Flat fee"],
                  ["DISTANCE", "Distance-based"],
                  ["ZONE", "Zone-based"],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setValue("pricingMode", mode)}
                  className={`rounded-md border px-3 py-1.5 text-sm transition-colors ${
                    watchedMode === mode
                      ? "border-primary bg-primary/5 font-medium text-primary"
                      : "border-border text-muted-foreground hover:border-muted-foreground"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* FLAT mode */}
            {watchedMode === "FLAT" && (
              <div className="max-w-xs">
                <Label htmlFor="deliveryFee">Customer charge (₹)</Label>
                <Input
                  id="deliveryFee"
                  type="number"
                  min={0}
                  step={0.01}
                  {...register("deliveryFee", { valueAsNumber: true })}
                  className="mt-1"
                />
              </div>
            )}

            {/* DISTANCE mode */}
            {watchedMode === "DISTANCE" && (
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <Label htmlFor="distanceKm">Distance (km)</Label>
                  <Input
                    id="distanceKm"
                    type="number"
                    min={0}
                    step={0.1}
                    placeholder="e.g. 12.5"
                    {...register("distanceKm", { valueAsNumber: true })}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="baseFeeUsed">Base fee (₹)</Label>
                  <Input
                    id="baseFeeUsed"
                    type="number"
                    min={0}
                    step={0.01}
                    placeholder={String(defaultSettings.distanceBaseFee)}
                    {...register("baseFeeUsed", { valueAsNumber: true })}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="ratePerKmUsed">Rate per km (₹)</Label>
                  <Input
                    id="ratePerKmUsed"
                    type="number"
                    min={0}
                    step={0.001}
                    placeholder={String(defaultSettings.distanceRatePerKm)}
                    {...register("ratePerKmUsed", { valueAsNumber: true })}
                    className="mt-1"
                  />
                </div>
              </div>
            )}

            {/* ZONE mode */}
            {watchedMode === "ZONE" && (
              <div className="max-w-xs">
                <Label>Delivery zone</Label>
                <select
                  {...register("zoneId")}
                  className="mt-1 flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <option value="">Select zone…</option>
                  {zones
                    .filter((z) => z.isActive)
                    .map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.name} — {formatCurrency(z.flatFee)}
                        {z.minKm !== null || z.maxKm !== null
                          ? ` (${z.minKm ?? 0}–${z.maxKm ?? "∞"} km)`
                          : ""}
                      </option>
                    ))}
                </select>
              </div>
            )}

            {/* Surcharges */}
            <Separator />
            <div>
              <p className="mb-3 text-sm font-medium">Surcharges</p>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <Label htmlFor="fuelSurcharge">
                    Fuel surcharge (₹)
                    {defaultSettings.deliveryFuelSurcharge > 0 && (
                      <button
                        type="button"
                        className="ml-2 text-xs text-primary underline"
                        onClick={() =>
                          setValue("fuelSurcharge", defaultSettings.deliveryFuelSurcharge)
                        }
                      >
                        Use default ({formatCurrency(defaultSettings.deliveryFuelSurcharge)})
                      </button>
                    )}
                  </Label>
                  <Input
                    id="fuelSurcharge"
                    type="number"
                    min={0}
                    step={0.01}
                    placeholder="0.00"
                    {...register("fuelSurcharge", { valueAsNumber: true })}
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="urgentFee">
                    Urgent fee (₹)
                    {defaultSettings.deliveryUrgentFee > 0 && (
                      <button
                        type="button"
                        className="ml-2 text-xs text-primary underline"
                        onClick={() => setValue("urgentFee", defaultSettings.deliveryUrgentFee)}
                      >
                        Use default ({formatCurrency(defaultSettings.deliveryUrgentFee)})
                      </button>
                    )}
                  </Label>
                  <Input
                    id="urgentFee"
                    type="number"
                    min={0}
                    step={0.01}
                    placeholder="0.00"
                    {...register("urgentFee", { valueAsNumber: true })}
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="nightFee">
                    Night fee (₹)
                    {defaultSettings.deliveryNightFee > 0 && (
                      <button
                        type="button"
                        className="ml-2 text-xs text-primary underline"
                        onClick={() => setValue("nightFee", defaultSettings.deliveryNightFee)}
                      >
                        Use default ({formatCurrency(defaultSettings.deliveryNightFee)})
                      </button>
                    )}
                    {isNight && (
                      <Badge
                        variant="outline"
                        className="ml-2 border-amber-300 text-xs text-amber-600"
                      >
                        Night window
                      </Badge>
                    )}
                  </Label>
                  <Input
                    id="nightFee"
                    type="number"
                    min={0}
                    step={0.01}
                    placeholder="0.00"
                    {...register("nightFee", { valueAsNumber: true })}
                    className="mt-1"
                  />
                </div>
              </div>
            </div>

            {/* Live pricing summary */}
            <div className="space-y-2 rounded-lg bg-muted/50 p-4 text-sm">
              <p className="mb-2 text-xs font-medium text-muted-foreground">Pricing breakdown</p>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Base charge</span>
                <span>{formatCurrency(breakdown.baseCharge)}</span>
              </div>
              {breakdown.fuelSurcharge > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Fuel surcharge</span>
                  <span>{formatCurrency(breakdown.fuelSurcharge)}</span>
                </div>
              )}
              {breakdown.urgentFee > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Urgent fee</span>
                  <span>{formatCurrency(breakdown.urgentFee)}</span>
                </div>
              )}
              {breakdown.nightFee > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Night fee</span>
                  <span>{formatCurrency(breakdown.nightFee)}</span>
                </div>
              )}
              <Separator />
              <div className="flex justify-between font-semibold">
                <span>Customer charge</span>
                <span>{formatCurrency(effectiveFee)}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Address ──────────────────────────────────────────────── */}
      {watchedType === "DELIVERY" && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Delivery address</CardTitle>
          </CardHeader>
          <CardContent>
            {addresses.length > 0 ? (
              <div className="space-y-2">
                {addresses.map((addr) => {
                  const selected = watch("addressId") === addr.id
                  return (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => setValue("addressId", addr.id)}
                      className={`w-full rounded-lg border-2 p-3 text-left text-sm transition-colors ${
                        selected
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-muted-foreground"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{addr.label}</span>
                        {addr.isDefault && (
                          <Badge variant="secondary" className="text-xs">
                            Default
                          </Badge>
                        )}
                      </div>
                      <p className="mt-0.5 text-muted-foreground">
                        {addr.line1}, {addr.city}, {addr.postcode}
                      </p>
                    </button>
                  )
                })}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                {mode === "create"
                  ? "Select an order above to load customer addresses."
                  : "No addresses available for this customer."}
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* ── Schedule + driver ─────────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Schedule &amp; driver</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="scheduledAt">Scheduled date &amp; time</Label>
              <Input
                id="scheduledAt"
                type="datetime-local"
                {...register("scheduledAt")}
                className="mt-1"
              />
              {isNight && (
                <p className="mt-1 text-xs text-amber-600">
                  This falls within the night delivery window (
                  {defaultSettings.deliveryNightFeeStartHour}:00–
                  {defaultSettings.deliveryNightFeeEndHour}:00).
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="driverStaffId">Assigned driver</Label>
              <select
                id="driverStaffId"
                {...register("driverStaffId")}
                className="mt-1 flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="">Unassigned</option>
                {staffOptions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <Label htmlFor="driverNotes">Driver notes</Label>
            <Textarea
              id="driverNotes"
              {...register("driverNotes")}
              placeholder="Parking info, entry codes, gate notes…"
              rows={2}
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="customerNotes">Customer notes</Label>
            <Textarea
              id="customerNotes"
              {...register("customerNotes")}
              placeholder="Notes to communicate to the customer about their delivery…"
              rows={2}
              className="mt-1"
            />
          </div>
        </CardContent>
      </Card>

      {/* ── Internal cost + P&L ──────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Internal cost tracking</CardTitle>
          <CardDescription>
            Not visible to the customer. Used for profit/loss calculation.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="max-w-xs">
            <Label htmlFor="internalCost">
              Internal delivery cost (₹)
              {watchedMode === "DISTANCE" &&
                watchedDistance &&
                defaultSettings.deliveryInternalCostPerKm > 0 && (
                  <span className="ml-2 text-xs text-muted-foreground">
                    Auto-filled from {watchedDistance?.toFixed(1)} km ×{" "}
                    {formatCurrency(defaultSettings.deliveryInternalCostPerKm)}/km
                  </span>
                )}
            </Label>
            <Input
              id="internalCost"
              type="number"
              min={0}
              step={0.01}
              placeholder="0.00"
              {...register("internalCost", { valueAsNumber: true })}
              className="mt-1"
            />
          </div>

          {profitLoss !== null && (
            <div
              className={`rounded-lg p-3 text-sm font-medium ${
                profitLoss >= 0
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400"
                  : "bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-400"
              }`}
            >
              {profitLoss >= 0 ? "Profit" : "Loss"}: {profitLoss >= 0 ? "+" : ""}
              {formatCurrency(Math.abs(profitLoss))}
              <span className="ml-2 text-xs font-normal opacity-70">
                ({formatCurrency(effectiveFee)} charge − {formatCurrency(internalCostNum)} cost)
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Submit ───────────────────────────────────────────────── */}
      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending
            ? mode === "create"
              ? "Creating…"
              : "Saving…"
            : mode === "create"
              ? "Create delivery"
              : "Save changes"}
        </Button>
      </div>
    </form>
  )
}
