"use client"

import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { SubmitButton } from "@/components/forms/SubmitButton"
import { useServerAction } from "@/hooks/use-server-action"
import { formatCurrency } from "@/lib/utils/currency"
import {
  StockAdjustSchema,
  MANUAL_TX_TYPES,
  TX_TYPE_LABELS,
  ADDITIVE_TX_TYPES,
  SUBTRACTIVE_TX_TYPES,
  UNIT_ABBREV,
  type StockAdjustInput,
} from "@/features/inventory/schemas/inventory.schema"
import { adjustStockAction } from "@/features/inventory/actions/inventory.actions"
import type { IngredientSummary } from "@/server/repositories/ingredient.repository"

interface StockAdjustDialogProps {
  ingredient: IngredientSummary | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

export function StockAdjustDialog({
  ingredient,
  open,
  onOpenChange,
  onSuccess,
}: StockAdjustDialogProps) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<StockAdjustInput>({
    resolver: zodResolver(StockAdjustSchema),
    defaultValues: { type: "RESTOCK", quantity: undefined as unknown as number },
  })

  const selectedType = watch("type")
  const quantity = watch("quantity")
  const direction = watch("direction")

  // Purchase price calculator state (RESTOCK only)
  const [totalPurchasePrice, setTotalPurchasePrice] = useState("")

  // Reset form when dialog opens with a new ingredient
  useEffect(() => {
    if (open) {
      reset({ type: "RESTOCK", quantity: undefined as unknown as number })
      setTotalPurchasePrice("")
    }
  }, [open, ingredient?.id, reset])

  function applyTotalPrice() {
    const qty = Number(quantity)
    const price = parseFloat(totalPurchasePrice)
    if (!qty || !price || qty <= 0 || price <= 0) return
    const calculated = Math.round((price / qty) * 10000) / 10000
    setValue("costPerUnit", calculated, { shouldValidate: true })
  }

  const { execute, isPending } = useServerAction(
    (input: StockAdjustInput) => adjustStockAction(ingredient!.id, input),
    {
      onSuccess: ({ stockBefore, stockAfter }) => {
        const unit = ingredient
          ? (UNIT_ABBREV[ingredient.unit as keyof typeof UNIT_ABBREV] ?? ingredient.unit)
          : ""
        toast.success(`Stock updated: ${stockBefore} → ${stockAfter} ${unit}`)
        onOpenChange(false)
        onSuccess?.()
      },
      onError: (err) => toast.error(err),
    }
  )

  if (!ingredient) return null

  const unitAbbrev = UNIT_ABBREV[ingredient.unit as keyof typeof UNIT_ABBREV] ?? ingredient.unit

  // Compute preview of new stock
  let previewStock: number | null = null
  if (quantity > 0 && !isNaN(quantity)) {
    if (ADDITIVE_TX_TYPES.has(selectedType)) {
      previewStock = ingredient.currentStock + quantity
    } else if (SUBTRACTIVE_TX_TYPES.has(selectedType)) {
      previewStock = Math.max(0, ingredient.currentStock - quantity)
    } else if (selectedType === "MANUAL_ADJUSTMENT" && direction) {
      previewStock =
        direction === "add"
          ? ingredient.currentStock + quantity
          : Math.max(0, ingredient.currentStock - quantity)
    }
  }

  const isRestock = selectedType === "RESTOCK"
  const isManual = selectedType === "MANUAL_ADJUSTMENT"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Adjust stock</DialogTitle>
          <DialogDescription>
            <span className="font-medium text-foreground">{ingredient.name}</span>
            <span className="ml-2 text-muted-foreground">
              Current: {ingredient.currentStock} {unitAbbrev}
            </span>
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit((data) => execute(data))} className="space-y-4">
          {/* Type */}
          <div>
            <Label>Adjustment type *</Label>
            <Select
              value={selectedType}
              onValueChange={(v) => {
                setValue("type", v as StockAdjustInput["type"])
                // Clear direction when switching away from MANUAL_ADJUSTMENT
                if (v !== "MANUAL_ADJUSTMENT") setValue("direction", undefined)
              }}
            >
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MANUAL_TX_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {TX_TYPE_LABELS[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.type && <p className="mt-1 text-xs text-destructive">{errors.type.message}</p>}
          </div>

          {/* Direction (MANUAL_ADJUSTMENT only) */}
          {isManual && (
            <div>
              <Label>Direction *</Label>
              <Select
                value={direction ?? ""}
                onValueChange={(v) => setValue("direction", v as "add" | "remove")}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select direction…" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="add">Add to stock</SelectItem>
                  <SelectItem value="remove">Remove from stock</SelectItem>
                </SelectContent>
              </Select>
              {errors.direction && (
                <p className="mt-1 text-xs text-destructive">{errors.direction.message}</p>
              )}
            </div>
          )}

          {/* Quantity */}
          <div>
            <Label htmlFor="quantity">Quantity ({unitAbbrev}) *</Label>
            <div className="mt-1 flex items-center gap-2">
              <Input
                id="quantity"
                type="number"
                step="0.001"
                min="0.001"
                placeholder="0"
                {...register("quantity")}
              />
              {previewStock !== null && (
                <div className="shrink-0 text-sm text-muted-foreground">
                  →{" "}
                  <span
                    className={
                      previewStock <= ingredient.lowStockThreshold &&
                      ingredient.lowStockThreshold > 0
                        ? "font-medium text-destructive"
                        : "font-medium text-foreground"
                    }
                  >
                    {previewStock.toFixed(3).replace(/\.?0+$/, "")} {unitAbbrev}
                  </span>
                </div>
              )}
            </div>
            {errors.quantity && (
              <p className="mt-1 text-xs text-destructive">{errors.quantity.message}</p>
            )}
          </div>

          {/* Updated cost (restock only) */}
          {isRestock && (
            <div className="space-y-3">
              <div>
                <Label htmlFor="costPerUnit">
                  Updated cost per unit (₹){" "}
                  <span className="font-normal text-muted-foreground">
                    — currently {formatCurrency(ingredient.costPerUnit)}
                  </span>
                </Label>
                <Input
                  id="costPerUnit"
                  type="number"
                  step="0.0001"
                  min="0"
                  placeholder="Leave blank to keep existing cost"
                  className="mt-1"
                  {...register("costPerUnit")}
                />
                {errors.costPerUnit && (
                  <p className="mt-1 text-xs text-destructive">{errors.costPerUnit.message}</p>
                )}
              </div>

              {/* Total purchase price calculator */}
              <div className="rounded-md border border-dashed bg-muted/40 px-3 py-2">
                <p className="mb-2 text-xs text-muted-foreground">
                  Or enter total purchase price to auto-calculate cost per unit
                </p>
                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <Label htmlFor="totalPrice" className="text-xs">
                      Total purchase price (₹)
                    </Label>
                    <Input
                      id="totalPrice"
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="e.g. 12.50"
                      className="mt-1 h-8 text-sm"
                      value={totalPurchasePrice}
                      onChange={(e) => setTotalPurchasePrice(e.target.value)}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={applyTotalPrice}
                    disabled={!totalPurchasePrice || !quantity}
                  >
                    Apply
                  </Button>
                </div>
                {totalPurchasePrice && quantity > 0 && parseFloat(totalPurchasePrice) > 0 && (
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    → ₹{(parseFloat(totalPurchasePrice) / Number(quantity)).toFixed(4)} per{" "}
                    {unitAbbrev}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Reference */}
          <div>
            <Label htmlFor="reference">Reference</Label>
            <Input
              id="reference"
              placeholder="e.g. Invoice #1234, Delivery note…"
              className="mt-1"
              {...register("reference")}
            />
          </div>

          {/* Note */}
          <div>
            <Label htmlFor="note">Note</Label>
            <Textarea
              id="note"
              rows={2}
              placeholder="Optional note for this adjustment…"
              className="mt-1 resize-none"
              {...register("note")}
            />
          </div>

          {/* Low stock warning */}
          {previewStock !== null &&
            ingredient.lowStockThreshold > 0 &&
            previewStock <= ingredient.lowStockThreshold && (
              <Badge variant="destructive" className="w-full justify-center py-1">
                Stock will be at or below the low stock threshold
              </Badge>
            )}

          <div className="flex gap-3 pt-1">
            <SubmitButton isPending={isPending} className="flex-1">
              Save adjustment
            </SubmitButton>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
