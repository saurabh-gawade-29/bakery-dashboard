"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import { BrandingSchema, type BrandingInput } from "@/features/settings/schemas/settings.schema"
import { saveBrandingAction } from "@/features/settings/actions/settings.actions"
import type { BusinessSettingsRow } from "@/features/settings/queries/settings.queries"

interface BrandingFormProps {
  settings: BusinessSettingsRow
}

export function BrandingForm({ settings }: BrandingFormProps) {
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle")
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<BrandingInput>({
    resolver: zodResolver(BrandingSchema),
    defaultValues: {
      invoicePrefix: settings.invoicePrefix,
      taxLabel: settings.taxLabel,
      bankName: settings.bankName ?? "",
      bankAccountName: settings.bankAccountName ?? "",
      bankSortCode: settings.bankSortCode ?? "",
      bankAccountNumber: settings.bankAccountNumber ?? "",
      bankIban: settings.bankIban ?? "",
      bankSwift: settings.bankSwift ?? "",
      paymentInstructions: settings.paymentInstructions ?? "",
    },
  })

  async function onSubmit(data: BrandingInput) {
    setStatus("saving")
    setErrorMsg(null)
    const result = await saveBrandingAction(data)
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
      {/* Invoice numbering */}
      <div className="space-y-4">
        <p className="text-sm font-medium">Invoice numbering</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="invoicePrefix">Invoice prefix</Label>
            <Input
              id="invoicePrefix"
              {...register("invoicePrefix")}
              className="mt-1"
              placeholder="INV"
            />
            {errors.invoicePrefix && (
              <p className="mt-1 text-xs text-destructive">{errors.invoicePrefix.message}</p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">
              e.g. &ldquo;INV&rdquo; → INV-0042. Currently at #{settings.invoiceNextNumber}.
            </p>
          </div>
          <div>
            <Label htmlFor="taxLabel">Tax label</Label>
            <Input id="taxLabel" {...register("taxLabel")} className="mt-1" placeholder="VAT" />
            {errors.taxLabel && (
              <p className="mt-1 text-xs text-destructive">{errors.taxLabel.message}</p>
            )}
          </div>
        </div>
      </div>

      <Separator />

      {/* Bank details */}
      <div className="space-y-4">
        <p className="text-sm font-medium">Bank details</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="bankName">Bank name</Label>
            <Input id="bankName" {...register("bankName")} className="mt-1" />
          </div>
          <div>
            <Label htmlFor="bankAccountName">Account name</Label>
            <Input id="bankAccountName" {...register("bankAccountName")} className="mt-1" />
          </div>
          <div>
            <Label htmlFor="bankSortCode">Sort code</Label>
            <Input
              id="bankSortCode"
              placeholder="00-00-00"
              {...register("bankSortCode")}
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="bankAccountNumber">Account number</Label>
            <Input id="bankAccountNumber" {...register("bankAccountNumber")} className="mt-1" />
          </div>
          <div>
            <Label htmlFor="bankIban">IBAN</Label>
            <Input id="bankIban" {...register("bankIban")} className="mt-1" />
          </div>
          <div>
            <Label htmlFor="bankSwift">SWIFT / BIC</Label>
            <Input id="bankSwift" {...register("bankSwift")} className="mt-1" />
          </div>
        </div>
        <div>
          <Label htmlFor="paymentInstructions">Payment instructions</Label>
          <Textarea
            id="paymentInstructions"
            rows={3}
            {...register("paymentInstructions")}
            className="mt-1"
            placeholder="Printed on invoices under payment details..."
          />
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
