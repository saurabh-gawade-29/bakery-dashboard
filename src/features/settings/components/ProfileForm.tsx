"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { ProfileSchema, type ProfileInput } from "@/features/settings/schemas/settings.schema"
import { saveProfileAction } from "@/features/settings/actions/settings.actions"
import type { BusinessSettingsRow } from "@/features/settings/queries/settings.queries"

interface ProfileFormProps {
  settings: BusinessSettingsRow
}

export function ProfileForm({ settings }: ProfileFormProps) {
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle")
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileInput>({
    resolver: zodResolver(ProfileSchema),
    defaultValues: {
      businessName: settings.businessName,
      addressLine1: settings.addressLine1 ?? "",
      addressLine2: settings.addressLine2 ?? "",
      city: settings.city ?? "",
      county: settings.county ?? "",
      postcode: settings.postcode ?? "",
      country: settings.country,
      phone: settings.phone ?? "",
      email: settings.email ?? "",
      website: settings.website ?? "",
      vatNumber: settings.vatNumber ?? "",
    },
  })

  async function onSubmit(data: ProfileInput) {
    setStatus("saving")
    setErrorMsg(null)
    const result = await saveProfileAction(data)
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
      {/* Business identity */}
      <div className="space-y-4">
        <div>
          <Label htmlFor="businessName">Business name *</Label>
          <Input id="businessName" {...register("businessName")} className="mt-1" />
          {errors.businessName && (
            <p className="mt-1 text-xs text-destructive">{errors.businessName.message}</p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" {...register("email")} className="mt-1" />
            {errors.email && (
              <p className="mt-1 text-xs text-destructive">{errors.email.message}</p>
            )}
          </div>
          <div>
            <Label htmlFor="phone">Phone</Label>
            <Input id="phone" {...register("phone")} className="mt-1" />
          </div>
        </div>

        <div>
          <Label htmlFor="website">Website</Label>
          <Input
            id="website"
            type="url"
            placeholder="https://"
            {...register("website")}
            className="mt-1"
          />
          {errors.website && (
            <p className="mt-1 text-xs text-destructive">{errors.website.message}</p>
          )}
        </div>

        <div>
          <Label htmlFor="vatNumber">VAT / Tax number</Label>
          <Input id="vatNumber" {...register("vatNumber")} className="mt-1" />
        </div>
      </div>

      <Separator />

      {/* Address */}
      <div className="space-y-4">
        <p className="text-sm font-medium">Address</p>
        <div>
          <Label htmlFor="addressLine1">Address line 1</Label>
          <Input id="addressLine1" {...register("addressLine1")} className="mt-1" />
        </div>
        <div>
          <Label htmlFor="addressLine2">Address line 2</Label>
          <Input id="addressLine2" {...register("addressLine2")} className="mt-1" />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="city">City</Label>
            <Input id="city" {...register("city")} className="mt-1" />
          </div>
          <div>
            <Label htmlFor="county">County</Label>
            <Input id="county" {...register("county")} className="mt-1" />
          </div>
          <div>
            <Label htmlFor="postcode">Postcode</Label>
            <Input id="postcode" {...register("postcode")} className="mt-1" />
          </div>
        </div>
        <div>
          <Label htmlFor="country">Country code</Label>
          <Input id="country" maxLength={2} {...register("country")} className="mt-1 w-24" />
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
