"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { saveDeliverySettingsAction } from "@/features/deliveries/actions/delivery.actions"
import {
  DeliverySettingsSchema,
  type DeliverySettingsValues,
} from "@/features/deliveries/schemas/delivery.schema"
import type { DeliverySettings } from "@/features/deliveries/queries/delivery.queries"

interface DeliverySettingsFormProps {
  settings: DeliverySettings | null
}

const HOUR_OPTIONS = Array.from({ length: 24 }, (_, i) => ({
  value: i,
  label: `${String(i).padStart(2, "0")}:00`,
}))

export function DeliverySettingsForm({ settings }: DeliverySettingsFormProps) {
  const [isPending, setIsPending] = useState(false)

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<DeliverySettingsValues>({
    resolver: zodResolver(DeliverySettingsSchema),
    defaultValues: {
      defaultDeliveryMode: settings?.defaultDeliveryMode ?? "FLAT",
      defaultFlatDeliveryFee: settings?.defaultFlatDeliveryFee ?? 0,
      distanceBaseFee: settings?.distanceBaseFee ?? 0,
      distanceRatePerKm: settings?.distanceRatePerKm ?? 0,
      bakeryAddressForGeo: settings?.bakeryAddressForGeo ?? null,
      deliveryFuelSurcharge: settings?.deliveryFuelSurcharge ?? 0,
      deliveryUrgentFee: settings?.deliveryUrgentFee ?? 0,
      deliveryNightFee: settings?.deliveryNightFee ?? 0,
      deliveryNightFeeStartHour: settings?.deliveryNightFeeStartHour ?? 20,
      deliveryNightFeeEndHour: settings?.deliveryNightFeeEndHour ?? 8,
      deliveryInternalCostPerKm: settings?.deliveryInternalCostPerKm ?? 0,
    },
  })

  const watchedMode = watch("defaultDeliveryMode")

  async function onSubmit(data: DeliverySettingsValues) {
    setIsPending(true)
    try {
      const result = await saveDeliverySettingsAction(data)
      if (result.success) {
        toast.success("Delivery settings saved")
      } else {
        toast.error(result.error)
      }
    } finally {
      setIsPending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
      {/* Default mode */}
      <section className="space-y-4">
        <div>
          <h3 className="font-medium">Default pricing mode</h3>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Pre-selects the pricing mode when creating a new delivery.
          </p>
        </div>
        <div className="flex gap-2">
          {(
            [
              ["FLAT", "Flat fee"],
              ["DISTANCE", "Distance-based"],
              ["ZONE", "Zone-based"],
            ] as const
          ).map(([mode, label]) => {
            const active = watchedMode === mode
            return (
              <label
                key={mode}
                className={`cursor-pointer rounded-md border-2 px-4 py-2 text-sm transition-colors ${
                  active
                    ? "border-primary bg-primary/5 font-medium text-primary"
                    : "border-border text-muted-foreground hover:border-muted-foreground"
                }`}
              >
                <input
                  type="radio"
                  {...register("defaultDeliveryMode")}
                  value={mode}
                  className="sr-only"
                />
                {label}
              </label>
            )
          })}
        </div>
      </section>

      <Separator />

      {/* Flat fee */}
      <section className="space-y-4">
        <h3 className="font-medium">Flat fee</h3>
        <div className="max-w-xs">
          <Label htmlFor="defaultFlatDeliveryFee">Default flat fee (₹)</Label>
          <Input
            id="defaultFlatDeliveryFee"
            type="number"
            min={0}
            step={0.01}
            {...register("defaultFlatDeliveryFee", { valueAsNumber: true })}
            className="mt-1"
          />
          {errors.defaultFlatDeliveryFee && (
            <p className="mt-1 text-xs text-destructive">{errors.defaultFlatDeliveryFee.message}</p>
          )}
        </div>
      </section>

      <Separator />

      {/* Distance-based */}
      <section className="space-y-4">
        <div>
          <h3 className="font-medium">Distance-based pricing</h3>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Customer charge = base fee + (distance × rate per km).
          </p>
        </div>
        <div className="grid max-w-lg gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="distanceBaseFee">Base fee (₹)</Label>
            <Input
              id="distanceBaseFee"
              type="number"
              min={0}
              step={0.01}
              {...register("distanceBaseFee", { valueAsNumber: true })}
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="distanceRatePerKm">Rate per km (₹)</Label>
            <Input
              id="distanceRatePerKm"
              type="number"
              min={0}
              step={0.001}
              {...register("distanceRatePerKm", { valueAsNumber: true })}
              className="mt-1"
            />
          </div>
        </div>
        <div>
          <Label htmlFor="bakeryAddressForGeo">
            Bakery address for distance calculation{" "}
            <span className="text-xs text-muted-foreground">(optional — used as origin)</span>
          </Label>
          <Input
            id="bakeryAddressForGeo"
            type="text"
            placeholder="e.g. 10 Baker Street, London, W1U 6TL"
            {...register("bakeryAddressForGeo")}
            className="mt-1 max-w-lg"
          />
        </div>
      </section>

      <Separator />

      {/* Surcharges */}
      <section className="space-y-4">
        <div>
          <h3 className="font-medium">Default surcharges</h3>
          <p className="mt-0.5 text-sm text-muted-foreground">
            These are defaults — can be overridden per delivery.
          </p>
        </div>
        <div className="grid max-w-lg gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="deliveryFuelSurcharge">Fuel surcharge (₹)</Label>
            <Input
              id="deliveryFuelSurcharge"
              type="number"
              min={0}
              step={0.01}
              {...register("deliveryFuelSurcharge", { valueAsNumber: true })}
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="deliveryUrgentFee">Urgent fee (₹)</Label>
            <Input
              id="deliveryUrgentFee"
              type="number"
              min={0}
              step={0.01}
              {...register("deliveryUrgentFee", { valueAsNumber: true })}
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="deliveryNightFee">Night fee (₹)</Label>
            <Input
              id="deliveryNightFee"
              type="number"
              min={0}
              step={0.01}
              {...register("deliveryNightFee", { valueAsNumber: true })}
              className="mt-1"
            />
          </div>
        </div>

        {/* Night window */}
        <div className="max-w-lg space-y-3 rounded-lg border p-4">
          <p className="text-sm font-medium">Night delivery window</p>
          <p className="text-xs text-muted-foreground">
            Deliveries scheduled within this window are flagged for the night surcharge.
          </p>
          <div className="flex items-center gap-3">
            <div>
              <Label htmlFor="nightStart" className="text-xs">
                Starts at
              </Label>
              <select
                id="nightStart"
                {...register("deliveryNightFeeStartHour", { valueAsNumber: true })}
                className="mt-1 flex h-9 w-24 rounded-md border border-input bg-background px-2 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                {HOUR_OPTIONS.map((h) => (
                  <option key={h.value} value={h.value}>
                    {h.label}
                  </option>
                ))}
              </select>
            </div>
            <span className="mt-4 text-muted-foreground">—</span>
            <div>
              <Label htmlFor="nightEnd" className="text-xs">
                Ends at
              </Label>
              <select
                id="nightEnd"
                {...register("deliveryNightFeeEndHour", { valueAsNumber: true })}
                className="mt-1 flex h-9 w-24 rounded-md border border-input bg-background px-2 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                {HOUR_OPTIONS.map((h) => (
                  <option key={h.value} value={h.value}>
                    {h.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      <Separator />

      {/* Internal cost */}
      <section className="space-y-4">
        <div>
          <h3 className="font-medium">Internal cost tracking</h3>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Used to auto-calculate driver cost from distance for P&amp;L.
          </p>
        </div>
        <div className="max-w-xs">
          <Label htmlFor="deliveryInternalCostPerKm">Internal cost per km (₹)</Label>
          <Input
            id="deliveryInternalCostPerKm"
            type="number"
            min={0}
            step={0.001}
            {...register("deliveryInternalCostPerKm", { valueAsNumber: true })}
            className="mt-1"
          />
          <p className="mt-1 text-xs text-muted-foreground">
            Covers driver wages and fuel. Used to auto-fill internal cost on distance deliveries.
          </p>
        </div>
      </section>

      <div>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving…" : "Save settings"}
        </Button>
      </div>
    </form>
  )
}
