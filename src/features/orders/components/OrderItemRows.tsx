"use client"

import {
  UseFieldArrayAppend,
  UseFieldArrayRemove,
  Control,
  UseFormWatch,
  UseFormSetValue,
  UseFormRegister,
} from "react-hook-form"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import { Trash2, Plus, Search } from "lucide-react"
import type {
  CreateOrderFormValues,
  OrderItemFormValues,
} from "@/features/orders/schemas/order.schema"
import type { ProductVariantOption } from "@/server/repositories/order.repository"
import { formatCurrency } from "@/lib/utils/currency"
import { useState } from "react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

interface OrderItemRowsProps {
  fields: (OrderItemFormValues & { _key: string })[]
  append: UseFieldArrayAppend<CreateOrderFormValues, "items">
  remove: UseFieldArrayRemove
  register: UseFormRegister<CreateOrderFormValues>
  watch: UseFormWatch<CreateOrderFormValues>
  setValue: UseFormSetValue<CreateOrderFormValues>
  variantOptions: ProductVariantOption[]
}

function VariantPicker({
  options,
  onSelect,
}: {
  options: ProductVariantOption[]
  onSelect: (v: ProductVariantOption) => void
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")

  const filtered = query.trim()
    ? options.filter((v) => {
        const q = query.toLowerCase()
        return (
          v.productName.toLowerCase().includes(q) ||
          v.variantLabel.toLowerCase().includes(q) ||
          v.sku?.toLowerCase().includes(q) ||
          v.flavor?.toLowerCase().includes(q) ||
          v.size?.toLowerCase().includes(q)
        )
      })
    : options

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          <Search className="mr-2 h-3.5 w-3.5" />
          Pick product
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="start">
        <div className="border-b p-2">
          <Input
            placeholder="Search products…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-8 text-sm"
            autoFocus
          />
        </div>
        <div className="max-h-64 overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No products found</p>
          ) : (
            filtered.map((v) => (
              <button
                key={v.id}
                type="button"
                className="w-full px-3 py-2 text-left text-sm transition-colors hover:bg-accent"
                onClick={() => {
                  onSelect(v)
                  setOpen(false)
                  setQuery("")
                }}
              >
                <div className="font-medium">{v.productName}</div>
                <div className="text-xs text-muted-foreground">
                  {v.variantLabel}
                  {v.flavor && ` · ${v.flavor}`}
                  {v.size && ` · ${v.size}`}
                  {v.basePrice !== null && (
                    <span className="ml-2 font-medium text-foreground">
                      {formatCurrency(v.basePrice)}
                    </span>
                  )}
                </div>
              </button>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}

export function OrderItemRows({
  fields,
  append,
  remove,
  register,
  watch,
  setValue,
  variantOptions,
}: OrderItemRowsProps) {
  const items = watch("items") ?? []

  function addCustomItem() {
    append({
      productVariantId: null,
      productNameSnapshot: "",
      variantLabelSnapshot: null,
      quantity: 1,
      unitPrice: 0,
      unitPriceOverride: undefined,
      cakeMessage: null,
      isAddon: false,
      customDescription: null,
      notes: null,
    })
  }

  function addVariantItem(v: ProductVariantOption) {
    append({
      productVariantId: v.id,
      productNameSnapshot: v.productName,
      variantLabelSnapshot: v.variantLabel,
      quantity: 1,
      unitPrice: v.basePrice ?? 0,
      unitPriceOverride: undefined,
      cakeMessage: null,
      isAddon: false,
      customDescription: null,
      notes: null,
    })
  }

  return (
    <div className="space-y-4">
      {fields.length === 0 && (
        <p className="rounded-lg border py-4 text-center text-sm text-muted-foreground">
          No items yet. Add a product or custom item below.
        </p>
      )}

      {fields.map((field, index) => {
        const item = items[index]
        const unitPrice = Number(item?.unitPrice ?? 0)
        const override = item?.unitPriceOverride
        const effectivePrice = override !== undefined ? Number(override) : unitPrice
        const qty = Number(item?.quantity ?? 1)
        const lineTotal = effectivePrice * qty

        return (
          <div key={field._key} className="space-y-3 rounded-lg border p-4">
            {/* Row header */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Label className="text-xs text-muted-foreground">#{index + 1}</Label>
                  {item?.productVariantId && (
                    <Badge variant="secondary" className="text-xs">
                      Linked to product
                    </Badge>
                  )}
                  {item?.isAddon && (
                    <Badge variant="outline" className="text-xs">
                      Addon
                    </Badge>
                  )}
                </div>
                <Input
                  {...register(`items.${index}.productNameSnapshot`)}
                  placeholder="Item name"
                  className="h-8 text-sm"
                />
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
                onClick={() => remove(index)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>

            {/* Variant label */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs text-muted-foreground">Variant / size label</Label>
                <Input
                  {...register(`items.${index}.variantLabelSnapshot`)}
                  placeholder="e.g. 8 inch, 2-tier"
                  className="mt-1 h-8 text-sm"
                />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Qty</Label>
                <Input
                  {...register(`items.${index}.quantity`, { valueAsNumber: true })}
                  type="number"
                  min={1}
                  step={1}
                  className="mt-1 h-8 text-sm"
                />
              </div>
            </div>

            {/* Pricing */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs text-muted-foreground">
                  Unit price {item?.productVariantId ? "(snapshot)" : ""}
                </Label>
                <Input
                  {...register(`items.${index}.unitPrice`, { valueAsNumber: true })}
                  type="number"
                  min={0}
                  step={0.01}
                  className="mt-1 h-8 text-sm"
                  readOnly={!!item?.productVariantId}
                />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">
                  Price override <span className="text-muted-foreground/60">(optional)</span>
                </Label>
                <Input
                  {...register(`items.${index}.unitPriceOverride`, { valueAsNumber: true })}
                  type="number"
                  min={0}
                  step={0.01}
                  placeholder="—"
                  className="mt-1 h-8 text-sm"
                />
              </div>
            </div>

            {/* Line total */}
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Line total</span>
              <span className="font-semibold">{formatCurrency(lineTotal)}</span>
            </div>

            {/* Cake message */}
            <div>
              <Label className="text-xs text-muted-foreground">
                Message on cake <span className="text-muted-foreground/60">(optional)</span>
              </Label>
              <Input
                {...register(`items.${index}.cakeMessage`)}
                placeholder="e.g. Happy Birthday Sarah!"
                className="mt-1 h-8 text-sm"
              />
            </div>

            {/* Custom description */}
            <div>
              <Label className="text-xs text-muted-foreground">
                Custom description <span className="text-muted-foreground/60">(optional)</span>
              </Label>
              <Textarea
                {...register(`items.${index}.customDescription`)}
                placeholder="Special cake requirements, design notes…"
                rows={2}
                className="mt-1 text-sm"
              />
            </div>

            {/* Notes */}
            <div>
              <Label className="text-xs text-muted-foreground">
                Internal notes <span className="text-muted-foreground/60">(optional)</span>
              </Label>
              <Input
                {...register(`items.${index}.notes`)}
                placeholder="Production notes, allergen reminders…"
                className="mt-1 h-8 text-sm"
              />
            </div>

            {/* Addon toggle */}
            <div className="flex items-center gap-2">
              <Switch
                id={`addon-${index}`}
                checked={item?.isAddon ?? false}
                onCheckedChange={(v) => setValue(`items.${index}.isAddon`, v)}
              />
              <Label htmlFor={`addon-${index}`} className="cursor-pointer text-xs">
                Addon item
              </Label>
            </div>
          </div>
        )
      })}

      {/* Add actions */}
      <div className="flex flex-wrap gap-2 pt-1">
        <VariantPicker options={variantOptions} onSelect={addVariantItem} />
        <Button type="button" variant="outline" size="sm" onClick={addCustomItem}>
          <Plus className="mr-2 h-3.5 w-3.5" />
          Custom item
        </Button>
      </div>
    </div>
  )
}
