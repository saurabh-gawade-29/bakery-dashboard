"use client"

import { useRouter } from "next/navigation"
import { useForm, useFieldArray } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"
import { Plus, Trash2, Star } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { SubmitButton } from "@/components/forms/SubmitButton"
import { useServerAction } from "@/hooks/use-server-action"
import {
  CreateCustomerSchema,
  UpdateCustomerSchema,
  FLAVORS,
  COMMON_ALLERGENS,
  type CreateCustomerInput,
  type UpdateCustomerInput,
} from "@/features/customers/schemas/customer.schema"
import {
  createCustomerAction,
  updateCustomerAction,
} from "@/features/customers/actions/customer.actions"
import type { CustomerDetail } from "@/server/repositories/customer.repository"

// ─── Props ────────────────────────────────────────────────────────

type FormMode = "create" | "edit"

interface CustomerFormProps {
  mode: FormMode
  customer?: CustomerDetail
}

// ─── Empty address defaults ───────────────────────────────────────

const emptyAddress = () => ({
  label: "Home",
  line1: "",
  line2: "",
  city: "",
  county: "",
  postcode: "",
  country: "GB",
  isDefault: false,
})

// ─── Tag Input ────────────────────────────────────────────────────

function TagInput({
  tags,
  onChange,
  placeholder,
}: {
  tags: string[]
  onChange: (t: string[]) => void
  placeholder?: string
}) {
  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault()
      const val = (e.currentTarget.value ?? "").trim()
      if (val && !tags.includes(val)) {
        onChange([...tags, val])
      }
      e.currentTarget.value = ""
    }
    if (e.key === "Backspace" && !e.currentTarget.value && tags.length > 0) {
      onChange(tags.slice(0, -1))
    }
  }

  return (
    <div className="mt-1 flex min-h-[38px] flex-wrap gap-1.5 rounded-md border border-input bg-background px-3 py-2 text-sm focus-within:ring-1 focus-within:ring-ring">
      {tags.map((tag) => (
        <span
          key={tag}
          className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-0.5 text-xs font-medium"
        >
          {tag}
          <button
            type="button"
            onClick={() => onChange(tags.filter((t) => t !== tag))}
            className="text-muted-foreground hover:text-foreground"
            aria-label={`Remove ${tag}`}
          >
            ×
          </button>
        </span>
      ))}
      <input
        type="text"
        placeholder={tags.length === 0 ? placeholder : ""}
        onKeyDown={handleKeyDown}
        className="min-w-[120px] flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
      />
    </div>
  )
}

// ─── Multi-toggle (badge selection) ──────────────────────────────

function BadgeToggleGroup({
  options,
  selected,
  onChange,
}: {
  options: readonly string[]
  selected: string[]
  onChange: (v: string[]) => void
}) {
  function toggle(opt: string) {
    onChange(selected.includes(opt) ? selected.filter((s) => s !== opt) : [...selected, opt])
  }

  return (
    <div className="mt-1 flex flex-wrap gap-2">
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          onClick={() => toggle(opt)}
          className={`inline-flex h-7 items-center rounded-full border px-3 text-xs font-medium transition-colors ${
            selected.includes(opt)
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-background text-muted-foreground hover:border-primary/60"
          }`}
        >
          {opt}
        </button>
      ))}
    </div>
  )
}

// ─── Main form ────────────────────────────────────────────────────

export function CustomerForm({ mode, customer }: CustomerFormProps) {
  const router = useRouter()
  const isEdit = mode === "edit"

  const createAction = useServerAction(createCustomerAction, {
    onSuccess: ({ id }) => {
      toast.success("Customer created")
      router.push(`/customers/${id}`)
    },
    onError: (err) => toast.error(err),
  })

  const updateAction = useServerAction(
    (input: UpdateCustomerInput) => updateCustomerAction(customer!.id, input),
    {
      onSuccess: () => {
        toast.success("Customer updated")
        router.push(`/customers/${customer!.id}`)
      },
      onError: (err) => toast.error(err),
    }
  )

  const isPending = isEdit ? updateAction.isPending : createAction.isPending

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    control,
    formState: { errors },
  } = useForm<CreateCustomerInput>({
    resolver: zodResolver(isEdit ? UpdateCustomerSchema : CreateCustomerSchema),
    defaultValues: customer
      ? {
          name: customer.name,
          email: customer.email ?? "",
          phone: customer.phone ?? "",
          notes: customer.notes ?? "",
          tags: customer.tags,
          preferredFlavors: customer.preferredFlavors,
          allergies: customer.allergies,
          marketingOptIn: customer.marketingOptIn,
          birthday: customer.birthday ?? "",
          isActive: customer.isActive,
          addresses: customer.addresses.map((a) => ({
            id: a.id,
            label: a.label,
            line1: a.line1,
            line2: a.line2 ?? "",
            city: a.city,
            county: a.county ?? "",
            postcode: a.postcode,
            country: a.country,
            isDefault: a.isDefault,
          })),
        }
      : {
          isActive: true,
          marketingOptIn: false,
          tags: [],
          preferredFlavors: [],
          allergies: [],
          addresses: [],
        },
  })

  const { fields, append, remove } = useFieldArray({ control, name: "addresses" })

  const watchedAddresses = watch("addresses") ?? []
  const preferredFlavors = watch("preferredFlavors") ?? []
  const allergies = watch("allergies") ?? []
  const tags = watch("tags") ?? []

  function setDefault(index: number) {
    watchedAddresses.forEach((_, i) => {
      setValue(`addresses.${i}.isDefault`, i === index)
    })
  }

  async function onSubmit(data: CreateCustomerInput) {
    if (isEdit) {
      await updateAction.execute(data as UpdateCustomerInput)
    } else {
      await createAction.execute(data)
    }
  }

  function fieldError(name: keyof CreateCustomerInput) {
    const e = errors[name]
    return e ? <p className="mt-1 text-xs text-destructive">{e.message as string}</p> : null
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
      {/* ── Section 1: Basic info ──────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Contact information</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="name">Full name *</Label>
            <Input id="name" placeholder="Jane Smith" className="mt-1" {...register("name")} />
            {fieldError("name")}
          </div>

          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="jane@example.com"
              className="mt-1"
              {...register("email")}
            />
            {fieldError("email")}
          </div>

          <div>
            <Label htmlFor="phone">Phone</Label>
            <Input
              id="phone"
              type="tel"
              placeholder="+44 7700 900000"
              className="mt-1"
              {...register("phone")}
            />
            {fieldError("phone")}
          </div>

          <div>
            <Label htmlFor="birthday">Birthday</Label>
            <Input id="birthday" type="date" className="mt-1" {...register("birthday")} />
            <p className="mt-1 text-xs text-muted-foreground">Used for birthday reminders</p>
          </div>

          <div className="flex items-center gap-2 pt-6">
            <input
              type="checkbox"
              id="marketingOptIn"
              className="h-4 w-4 rounded border-input accent-primary"
              {...register("marketingOptIn")}
            />
            <label htmlFor="marketingOptIn" className="text-sm">
              Opted in to marketing communications
            </label>
          </div>

          {isEdit && (
            <div className="flex items-center gap-2 sm:col-span-2">
              <input
                type="checkbox"
                id="isActive"
                className="h-4 w-4 rounded border-input accent-primary"
                {...register("isActive")}
              />
              <label htmlFor="isActive" className="text-sm">
                Active customer
              </label>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Section 2: Preferences ────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Preferences</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div>
            <Label>Preferred flavours</Label>
            <p className="mb-1 text-xs text-muted-foreground">Click to toggle</p>
            <BadgeToggleGroup
              options={FLAVORS}
              selected={preferredFlavors}
              onChange={(v) => setValue("preferredFlavors", v)}
            />
          </div>

          <Separator />

          <div>
            <Label>Known allergens</Label>
            <p className="mb-1 text-xs text-muted-foreground">Click to toggle</p>
            <BadgeToggleGroup
              options={COMMON_ALLERGENS}
              selected={allergies}
              onChange={(v) => setValue("allergies", v)}
            />
            <div className="mt-2">
              <Label className="text-xs text-muted-foreground">
                Other allergens (press Enter to add)
              </Label>
              <TagInput
                tags={allergies.filter((a) => !(COMMON_ALLERGENS as readonly string[]).includes(a))}
                onChange={(custom) => {
                  const common = allergies.filter((a) =>
                    (COMMON_ALLERGENS as readonly string[]).includes(a)
                  )
                  setValue("allergies", [...common, ...custom])
                }}
                placeholder="e.g. Kiwi, Mustard…"
              />
            </div>
          </div>

          <Separator />

          <div>
            <Label>Tags</Label>
            <p className="mb-1 text-xs text-muted-foreground">Press Enter or comma to add</p>
            <TagInput
              tags={tags}
              onChange={(v) => setValue("tags", v)}
              placeholder="e.g. VIP, Wedding, Regular…"
            />
          </div>

          <div>
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              rows={3}
              placeholder="Special requirements, preferences, delivery notes…"
              className="mt-1 resize-none"
              {...register("notes")}
            />
          </div>
        </CardContent>
      </Card>

      {/* ── Section 3: Addresses ──────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Addresses</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {fields.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No addresses added. Addresses can also be added from the customer profile.
            </p>
          )}

          {fields.map((field, index) => {
            const addr = watchedAddresses[index]
            return (
              <div key={field.id} className="group relative space-y-3 rounded-lg border p-4">
                {/* Header row */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Input
                      placeholder="Label (e.g. Home, Work)"
                      className="h-7 w-36 text-sm font-medium"
                      {...control.register(`addresses.${index}.label`)}
                    />
                    {addr?.isDefault && (
                      <Badge variant="secondary" className="gap-1 text-xs">
                        <Star className="h-2.5 w-2.5 fill-current" /> Default
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    {!addr?.isDefault && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 text-xs text-muted-foreground"
                        onClick={() => setDefault(index)}
                      >
                        Set default
                      </Button>
                    )}
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      className="p-1 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
                      aria-label="Remove address"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <Label className="text-xs">Address line 1 *</Label>
                    <Input
                      placeholder="123 Bakery Street"
                      className="mt-1 h-8 text-sm"
                      {...control.register(`addresses.${index}.line1`)}
                    />
                    {(errors.addresses?.[index] as { line1?: { message?: string } })?.line1 && (
                      <p className="mt-0.5 text-xs text-destructive">
                        {
                          (errors.addresses?.[index] as { line1?: { message?: string } })?.line1
                            ?.message
                        }
                      </p>
                    )}
                  </div>
                  <div className="sm:col-span-2">
                    <Label className="text-xs">Address line 2</Label>
                    <Input
                      placeholder="Apartment, suite, floor…"
                      className="mt-1 h-8 text-sm"
                      {...control.register(`addresses.${index}.line2`)}
                    />
                  </div>
                  <div>
                    <Label className="text-xs">City *</Label>
                    <Input
                      placeholder="London"
                      className="mt-1 h-8 text-sm"
                      {...control.register(`addresses.${index}.city`)}
                    />
                  </div>
                  <div>
                    <Label className="text-xs">County</Label>
                    <Input
                      placeholder="Greater London"
                      className="mt-1 h-8 text-sm"
                      {...control.register(`addresses.${index}.county`)}
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Postcode *</Label>
                    <Input
                      placeholder="SW1A 1AA"
                      className="mt-1 h-8 text-sm"
                      {...control.register(`addresses.${index}.postcode`)}
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Country</Label>
                    <Input
                      placeholder="GB"
                      maxLength={2}
                      className="mt-1 h-8 text-sm uppercase"
                      {...control.register(`addresses.${index}.country`)}
                    />
                  </div>
                </div>
              </div>
            )
          })}

          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => {
              const isFirst = fields.length === 0
              append({ ...emptyAddress(), isDefault: isFirst })
            }}
          >
            <Plus className="mr-2 h-4 w-4" />
            Add address
          </Button>
        </CardContent>
      </Card>

      {/* ── Submit ─────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 pb-4">
        <SubmitButton isPending={isPending}>
          {isEdit ? "Save changes" : "Create customer"}
        </SubmitButton>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push(isEdit ? `/customers/${customer!.id}` : "/customers")}
        >
          Cancel
        </Button>
      </div>
    </form>
  )
}
