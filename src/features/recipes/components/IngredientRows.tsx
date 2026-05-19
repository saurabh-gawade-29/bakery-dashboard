"use client"

import { useCallback } from "react"
import { Trash2, Plus, AlertTriangle } from "lucide-react"
import type { UseFieldArrayReturn, UseFormSetValue, UseFormWatch, Control } from "react-hook-form"
import { useFieldArray } from "react-hook-form"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { formatCurrency } from "@/lib/utils/currency"
import { UNIT_ABBREV } from "@/features/inventory/schemas/inventory.schema"
import type { CreateRecipeInput } from "@/features/recipes/schemas/recipe.schema"
import type { IngredientOption } from "@/server/repositories/recipe.repository"

// ─── Types ────────────────────────────────────────────────────────

interface IngredientRowsProps {
  control: Control<CreateRecipeInput>
  watch: UseFormWatch<CreateRecipeInput>
  setValue: UseFormSetValue<CreateRecipeInput>
  ingredientOptions: IngredientOption[]
  error?: string
}

// ─── Component ────────────────────────────────────────────────────

export function IngredientRows({
  control,
  watch,
  setValue,
  ingredientOptions,
  error,
}: IngredientRowsProps) {
  const { fields, append, remove } = useFieldArray({
    control,
    name: "ingredients",
  })

  const watchedIngredients = watch("ingredients") ?? []

  // Map ingredient options by id for fast lookup
  const optionById = useCallback(
    (id: string) => ingredientOptions.find((o) => o.id === id),
    [ingredientOptions]
  )

  function handleIngredientChange(index: number, ingredientId: string) {
    setValue(`ingredients.${index}.ingredientId`, ingredientId)
    const opt = optionById(ingredientId)
    if (opt) {
      setValue(`ingredients.${index}.unit`, opt.unit)
    }
  }

  function addRow() {
    append({
      ingredientId: "",
      quantity: 0,
      unit: "KG" as const,
      notes: "",
    })
  }

  // Compute live subtotal for a row
  function rowSubtotal(index: number): number | null {
    const watched = watchedIngredients[index]
    if (!watched) return null
    const opt = optionById(watched.ingredientId)
    if (!opt || !(watched.quantity > 0)) return null
    return Math.round(watched.quantity * opt.costPerUnit * 100) / 100
  }

  // Overall ingredient cost preview
  const ingredientTotal = watchedIngredients.reduce((sum, row, idx) => {
    const st = rowSubtotal(idx)
    return st !== null ? sum + st : sum
  }, 0)

  return (
    <div className="space-y-3">
      {error && <p className="text-sm text-destructive">{error}</p>}

      {fields.length === 0 ? (
        <div className="rounded-lg border border-dashed bg-muted/30 py-8 text-center">
          <p className="text-sm text-muted-foreground">
            No ingredients yet. Click &quot;Add ingredient&quot; to start.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-xs font-medium text-muted-foreground">
                <th className="pb-2 text-left">Ingredient *</th>
                <th className="w-24 pb-2 pl-2 text-right">Qty *</th>
                <th className="w-20 pb-2 pl-2">Unit</th>
                <th className="hidden w-28 pb-2 pl-2 text-right sm:table-cell">Cost/unit</th>
                <th className="hidden w-28 pb-2 pl-2 text-right sm:table-cell">Subtotal</th>
                <th className="w-8 pb-2 pl-2" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {fields.map((field, index) => {
                const watched = watchedIngredients[index]
                const opt = watched ? optionById(watched.ingredientId) : undefined
                const subtotal = rowSubtotal(index)
                const isLowStock = opt && opt.currentStock <= 0

                return (
                  <tr key={field.id} className="group">
                    {/* Ingredient select */}
                    <td className="py-2 pr-2">
                      <Select
                        value={watched?.ingredientId ?? ""}
                        onValueChange={(v) => handleIngredientChange(index, v)}
                      >
                        <SelectTrigger className="h-8">
                          <SelectValue placeholder="Select ingredient…" />
                        </SelectTrigger>
                        <SelectContent className="max-h-64">
                          {ingredientOptions.map((opt) => (
                            <SelectItem key={opt.id} value={opt.id}>
                              <span className="flex items-center gap-2">
                                {opt.name}
                                {opt.category && (
                                  <span className="text-xs text-muted-foreground">
                                    {opt.category}
                                  </span>
                                )}
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {isLowStock && (
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400">
                          <AlertTriangle className="h-3 w-3" />
                          Out of stock
                        </p>
                      )}
                    </td>

                    {/* Quantity */}
                    <td className="py-2 pl-2">
                      <Input
                        type="number"
                        step="0.001"
                        min="0.001"
                        placeholder="0"
                        className="h-8 w-24 text-right"
                        {...control.register(`ingredients.${index}.quantity`)}
                      />
                    </td>

                    {/* Unit (auto-filled, display-only) */}
                    <td className="py-2 pl-2 text-center">
                      <Badge variant="outline" className="text-xs">
                        {opt
                          ? (UNIT_ABBREV[opt.unit as keyof typeof UNIT_ABBREV] ?? opt.unit)
                          : "—"}
                      </Badge>
                    </td>

                    {/* Cost per unit (from ingredient) */}
                    <td className="hidden py-2 pl-2 text-right text-muted-foreground sm:table-cell">
                      {opt ? formatCurrency(opt.costPerUnit) : "—"}
                    </td>

                    {/* Subtotal */}
                    <td className="hidden py-2 pl-2 text-right font-medium sm:table-cell">
                      {subtotal !== null ? (
                        <span className="text-foreground">{formatCurrency(subtotal)}</span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>

                    {/* Remove */}
                    <td className="py-2 pl-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground opacity-0 hover:text-destructive group-hover:opacity-100"
                        onClick={() => remove(index)}
                      >
                        <Trash2 className="h-4 w-4" />
                        <span className="sr-only">Remove</span>
                      </Button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
            {fields.length > 0 && (
              <tfoot>
                <tr className="border-t">
                  <td
                    colSpan={4}
                    className="hidden pt-2 text-xs text-muted-foreground sm:table-cell"
                  >
                    Ingredient total
                  </td>
                  <td className="hidden pt-2 text-right font-semibold sm:table-cell">
                    {formatCurrency(ingredientTotal)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}

      <Button type="button" variant="outline" size="sm" onClick={addRow} className="gap-2">
        <Plus className="h-4 w-4" />
        Add ingredient
      </Button>
    </div>
  )
}
