"use client"

import { useFieldArray } from "react-hook-form"
import type { Control, UseFormWatch, UseFormSetValue } from "react-hook-form"
import { Plus, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { formatCurrency } from "@/lib/utils/currency"
import { FLAVORS, SIZES } from "@/features/recipes/schemas/recipe.schema"
import type { RecipeOption } from "@/server/repositories/product.repository"
import type { CreateProductInput } from "@/features/products/schemas/product.schema"

// ─── Types ────────────────────────────────────────────────────────

interface VariantRowsProps {
  control: Control<CreateProductInput>
  watch: UseFormWatch<CreateProductInput>
  setValue: UseFormSetValue<CreateProductInput>
  recipeOptions: RecipeOption[]
  error?: string
}

// ─── Helpers ──────────────────────────────────────────────────────

const round2 = (v: number) => Math.round(v * 100) / 100

function computePrice(
  recipeCost: number,
  mode: string,
  markup?: number | null,
  margin?: number | null,
  manual?: number | null
): number | null {
  if (mode === "MANUAL") return manual ?? null
  if (mode === "MARKUP") {
    const pct = markup ?? 40
    return round2(recipeCost * (1 + pct / 100))
  }
  if (mode === "MARGIN") {
    const pct = Math.min(margin ?? 30, 99.99)
    return round2(recipeCost / (1 - pct / 100))
  }
  return null
}

// ─── Empty variant defaults ────────────────────────────────────────

const emptyVariant = (): CreateProductInput["variants"][number] => ({
  label: "",
  description: "",
  flavor: "",
  size: "",
  sku: "",
  recipeId: "",
  recipeMultiplier: 1,
  pricingMode: "MARKUP",
  markupPct: 40,
  targetMarginPct: 30,
  manualPrice: undefined,
  isActive: true,
  sortOrder: 0,
})

// ─── Component ────────────────────────────────────────────────────

export function VariantRows({ control, watch, setValue, recipeOptions, error }: VariantRowsProps) {
  const { fields, append, remove } = useFieldArray({
    control,
    name: "variants",
  })

  const watchedVariants = watch("variants") ?? []

  function handleRecipeChange(index: number, recipeId: string) {
    setValue(`variants.${index}.recipeId`, recipeId === "__none__" ? "" : recipeId)
  }

  function handleSelectChange(
    index: number,
    field: "flavor" | "size" | "pricingMode",
    value: string
  ) {
    setValue(`variants.${index}.${field}`, value === "__none__" ? "" : (value as never))
  }

  return (
    <div className="space-y-6">
      {error && <p className="text-sm text-destructive">{error}</p>}

      {fields.map((field, index) => {
        const v = watchedVariants[index]
        const recipe = recipeOptions.find((r) => r.id === v?.recipeId)
        const multiplier = Number(v?.recipeMultiplier ?? 1)
        const recipeCost = recipe ? round2(recipe.totalCost * multiplier) : null
        const price =
          recipeCost != null
            ? computePrice(
                recipeCost,
                v?.pricingMode ?? "MARKUP",
                v?.markupPct,
                v?.targetMarginPct,
                v?.manualPrice
              )
            : v?.pricingMode === "MANUAL"
              ? (v?.manualPrice ?? null)
              : null

        return (
          <div key={field.id} className="group relative space-y-4 rounded-lg border p-4">
            {/* Remove button */}
            {fields.length > 1 && (
              <button
                type="button"
                onClick={() => remove(index)}
                className="absolute right-3 top-3 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
                aria-label="Remove variant"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}

            {/* Badge row */}
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="text-xs">
                Variant {index + 1}
              </Badge>
              {v?.isActive === false && (
                <Badge variant="secondary" className="text-xs">
                  Inactive
                </Badge>
              )}
              {price != null && (
                <Badge variant="secondary" className="font-mono text-xs">
                  {formatCurrency(price)}
                </Badge>
              )}
            </div>

            {/* Row 1: Label + SKU */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Label *</Label>
                <Input
                  placeholder="e.g. 6-inch, Standard, Gluten-free…"
                  className="mt-1"
                  {...control.register(`variants.${index}.label`)}
                />
              </div>
              <div>
                <Label>SKU</Label>
                <Input
                  placeholder="e.g. BDAY-CHOC-6IN"
                  className="mt-1"
                  {...control.register(`variants.${index}.sku`)}
                />
              </div>
            </div>

            {/* Row 2: Flavor + Size */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Flavour</Label>
                <Select
                  value={v?.flavor || "__none__"}
                  onValueChange={(val) => handleSelectChange(index, "flavor", val)}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select flavour…" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">— None —</SelectItem>
                    {FLAVORS.map((f) => (
                      <SelectItem key={f} value={f}>
                        {f}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Size</Label>
                <Select
                  value={v?.size || "__none__"}
                  onValueChange={(val) => handleSelectChange(index, "size", val)}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select size…" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">— None —</SelectItem>
                    {SIZES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Separator />

            {/* Row 3: Recipe + Multiplier */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <Label>Recipe (optional)</Label>
                <Select
                  value={v?.recipeId || "__none__"}
                  onValueChange={(val) => handleRecipeChange(index, val)}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Link a recipe…" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">— No recipe —</SelectItem>
                    {recipeOptions.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        {r.name}
                        {r.totalCost > 0 && (
                          <span className="ml-2 text-xs text-muted-foreground">
                            ({formatCurrency(r.totalCost)} cost)
                          </span>
                        )}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Multiplier</Label>
                <Input
                  type="number"
                  step="0.5"
                  min="0.01"
                  placeholder="1"
                  className="mt-1"
                  {...control.register(`variants.${index}.recipeMultiplier`)}
                />
                {recipe && multiplier !== 1 && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Cost: {formatCurrency(recipe.totalCost * multiplier)}
                  </p>
                )}
              </div>
            </div>

            {/* Row 4: Pricing mode */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <Label>Pricing mode</Label>
                <Select
                  value={v?.pricingMode ?? "MARKUP"}
                  onValueChange={(val) => handleSelectChange(index, "pricingMode", val)}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MARKUP">Markup %</SelectItem>
                    <SelectItem value="MARGIN">Margin %</SelectItem>
                    <SelectItem value="MANUAL">Manual price</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {v?.pricingMode === "MARKUP" && (
                <div>
                  <Label>Markup %</Label>
                  <Input
                    type="number"
                    step="0.1"
                    min="0"
                    placeholder="40"
                    className="mt-1"
                    {...control.register(`variants.${index}.markupPct`)}
                  />
                  {recipeCost != null && price != null && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Selling price: {formatCurrency(price)}
                    </p>
                  )}
                </div>
              )}

              {v?.pricingMode === "MARGIN" && (
                <div>
                  <Label>Target margin %</Label>
                  <Input
                    type="number"
                    step="0.1"
                    min="0"
                    max="99"
                    placeholder="30"
                    className="mt-1"
                    {...control.register(`variants.${index}.targetMarginPct`)}
                  />
                  {recipeCost != null && price != null && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Selling price: {formatCurrency(price)}
                    </p>
                  )}
                </div>
              )}

              {v?.pricingMode === "MANUAL" && (
                <div>
                  <Label>Manual price (₹)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    className="mt-1"
                    {...control.register(`variants.${index}.manualPrice`)}
                  />
                </div>
              )}
            </div>

            {/* Row 5: Active toggle */}
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id={`variant-active-${index}`}
                className="h-4 w-4 rounded border-input accent-primary"
                {...control.register(`variants.${index}.isActive`)}
              />
              <label htmlFor={`variant-active-${index}`} className="text-sm">
                Active (visible in order creation)
              </label>
            </div>
          </div>
        )
      })}

      <Button
        type="button"
        variant="outline"
        className="w-full"
        onClick={() => append(emptyVariant())}
      >
        <Plus className="mr-2 h-4 w-4" />
        Add variant
      </Button>
    </div>
  )
}
