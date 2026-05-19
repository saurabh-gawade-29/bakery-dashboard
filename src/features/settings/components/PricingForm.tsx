"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { PricingSchema, type PricingInput } from "@/features/settings/schemas/settings.schema"
import { savePricingAction } from "@/features/settings/actions/settings.actions"
import type { BusinessSettingsRow } from "@/features/settings/queries/settings.queries"

interface PricingFormProps {
  settings: BusinessSettingsRow
}

export function PricingForm({ settings }: PricingFormProps) {
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle")
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PricingInput>({
    resolver: zodResolver(PricingSchema),
    defaultValues: {
      currency: settings.currency,
      locale: settings.locale,
      defaultTaxRate: settings.defaultTaxRate,
      hourlyLaborRate: settings.hourlyLaborRate,
      monthlyOverheadCost: settings.monthlyOverheadCost,
      estimatedMonthlyUnits: settings.estimatedMonthlyUnits,
    },
  })

  async function onSubmit(data: PricingInput) {
    setStatus("saving")
    setErrorMsg(null)
    const result = await savePricingAction(data)
    if (result.success) {
      setStatus("saved")
      setTimeout(() => setStatus("idle"), 2500)
    } else {
      setStatus("error")
      setErrorMsg(result.error ?? "Failed to save")
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Currency */}
      <div className="space-y-4">
        <p className="text-sm font-medium">Currency &amp; locale</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="currency">Currency code</Label>
            <Input
              id="currency"
              maxLength={3}
              placeholder="INR"
              {...register("currency")}
              className="mt-1 uppercase"
            />
            {errors.currency && (
              <p className="mt-1 text-xs text-destructive">{errors.currency.message}</p>
            )}
          </div>
          <div>
            <Label htmlFor="locale">Locale</Label>
            <Input id="locale" placeholder="en-IN" {...register("locale")} className="mt-1" />
            <p className="mt-1 text-xs text-muted-foreground">e.g. en-IN, en-US, fr-FR</p>
          </div>
        </div>
        <div>
          <Label htmlFor="defaultTaxRate">Default tax rate (%)</Label>
          <Input
            id="defaultTaxRate"
            type="number"
            step="0.01"
            min="0"
            max="100"
            {...register("defaultTaxRate")}
            className="mt-1 w-32"
          />
          {errors.defaultTaxRate && (
            <p className="mt-1 text-xs text-destructive">{errors.defaultTaxRate.message}</p>
          )}
        </div>
      </div>

      <Separator />

      {/* Labor & overhead */}
      <div className="space-y-4">
        <p className="text-sm font-medium">Labor &amp; overhead</p>
        <p className="text-xs text-muted-foreground">
          Used in recipe costing and profit calculations.
        </p>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="hourlyLaborRate">Hourly labor rate</Label>
            <Input
              id="hourlyLaborRate"
              type="number"
              step="0.01"
              min="0"
              {...register("hourlyLaborRate")}
              className="mt-1"
            />
            {errors.hourlyLaborRate && (
              <p className="mt-1 text-xs text-destructive">{errors.hourlyLaborRate.message}</p>
            )}
          </div>
          <div>
            <Label htmlFor="monthlyOverheadCost">Monthly overhead</Label>
            <Input
              id="monthlyOverheadCost"
              type="number"
              step="0.01"
              min="0"
              {...register("monthlyOverheadCost")}
              className="mt-1"
            />
            {errors.monthlyOverheadCost && (
              <p className="mt-1 text-xs text-destructive">{errors.monthlyOverheadCost.message}</p>
            )}
          </div>
          <div>
            <Label htmlFor="estimatedMonthlyUnits">Est. monthly units</Label>
            <Input
              id="estimatedMonthlyUnits"
              type="number"
              step="1"
              min="1"
              {...register("estimatedMonthlyUnits")}
              className="mt-1"
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Overhead spread per unit = monthly overhead ÷ units
            </p>
          </div>
        </div>
      </div>

      {/* Footer */}
      {errorMsg && <p className="text-sm text-destructive">{errorMsg}</p>}
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={status === "saving"}>
          {status === "saving" ? "Saving..." : "Save changes"}
        </Button>
        {status === "saved" && <span className="text-sm font-medium text-emerald-600">Saved</span>}
      </div>
    </form>
  )
}
