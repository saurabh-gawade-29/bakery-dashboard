"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Calculator } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { SubmitButton } from "@/components/forms/SubmitButton"
import { useServerAction } from "@/hooks/use-server-action"
import {
  CreateIngredientSchema,
  UpdateIngredientSchema,
  MEASUREMENT_UNITS,
  UNIT_LABELS,
  UNIT_ABBREV,
  type CreateIngredientInput,
  type UpdateIngredientInput,
} from "@/features/inventory/schemas/inventory.schema"
import {
  createIngredientAction,
  updateIngredientAction,
} from "@/features/inventory/actions/inventory.actions"
import type { IngredientDetail } from "@/server/repositories/ingredient.repository"
import type { SupplierOption } from "@/features/inventory/queries/inventory.queries"

interface IngredientFormProps {
  /** Existing ingredient to edit — omit for create mode */
  ingredient?: IngredientDetail
  suppliers: SupplierOption[]
}

export function IngredientForm({ ingredient, suppliers }: IngredientFormProps) {
  const router = useRouter()
  const isEdit = !!ingredient

  // Purchase price calculator (UI-only — not stored; derives costPerUnit)
  const [purchaseQty, setPurchaseQty] = useState("")
  const [purchasePrice, setPurchasePrice] = useState("")

  // ── Create ─────────────────────────────────────────────────────

  const createAction = useServerAction(createIngredientAction, {
    onSuccess: ({ id }) => {
      toast.success("Ingredient created")
      router.push(`/inventory/${id}`)
    },
    onError: (err) => toast.error(err),
  })

  // ── Edit ───────────────────────────────────────────────────────

  const updateAction = useServerAction(
    (input: UpdateIngredientInput) => updateIngredientAction(ingredient!.id, input),
    {
      onSuccess: () => {
        toast.success("Ingredient updated")
        router.push(`/inventory/${ingredient!.id}`)
      },
      onError: (err) => toast.error(err),
    }
  )

  const isPending = isEdit ? updateAction.isPending : createAction.isPending

  // ── Form ───────────────────────────────────────────────────────

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CreateIngredientInput>({
    resolver: zodResolver(isEdit ? UpdateIngredientSchema : CreateIngredientSchema),
    defaultValues: ingredient
      ? {
          name: ingredient.name,
          description: ingredient.description ?? "",
          category: ingredient.category ?? "",
          unit: ingredient.unit as CreateIngredientInput["unit"],
          costPerUnit: ingredient.costPerUnit,
          currentStock: ingredient.currentStock,
          lowStockThreshold: ingredient.lowStockThreshold,
          supplierId: ingredient.supplierId ?? "",
          sku: ingredient.sku ?? "",
        }
      : {
          currentStock: 0,
          lowStockThreshold: 0,
          costPerUnit: 0,
        },
  })

  const selectedUnit = watch("unit")
  const selectedSupplier = watch("supplierId")

  // Derive cost per unit from purchase calculator and sync into the field
  function applyPurchaseCalculator() {
    const qty = parseFloat(purchaseQty)
    const price = parseFloat(purchasePrice)
    if (!qty || !price || qty <= 0 || price <= 0) return
    const calculated = Math.round((price / qty) * 10000) / 10000
    setValue("costPerUnit", calculated, { shouldValidate: true })
  }

  async function onSubmit(data: CreateIngredientInput) {
    if (isEdit) {
      await updateAction.execute(data as UpdateIngredientInput)
    } else {
      await createAction.execute(data)
    }
  }

  // ── Field error helper ─────────────────────────────────────────

  function fieldError(name: keyof CreateIngredientInput) {
    const err = errors[name]
    if (!err) return null
    return <p className="mt-1 text-xs text-destructive">{err.message as string}</p>
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Basic info */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label htmlFor="name">Name *</Label>
          <Input id="name" placeholder="e.g. Plain flour" className="mt-1" {...register("name")} />
          {fieldError("name")}
        </div>

        <div className="sm:col-span-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            placeholder="Optional notes about this ingredient"
            rows={2}
            className="mt-1 resize-none"
            {...register("description")}
          />
          {fieldError("description")}
        </div>

        <div>
          <Label htmlFor="category">Category</Label>
          <Input
            id="category"
            placeholder="e.g. Dry goods, Dairy, Flavouring…"
            className="mt-1"
            {...register("category")}
          />
          {fieldError("category")}
        </div>

        <div>
          <Label htmlFor="sku">SKU / Code</Label>
          <Input
            id="sku"
            placeholder="Optional internal code"
            className="mt-1"
            {...register("sku")}
          />
          {fieldError("sku")}
        </div>
      </div>

      <Separator />

      {/* Measurement & cost */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="unit">Measurement unit *</Label>
          <Select
            value={selectedUnit}
            onValueChange={(v) => setValue("unit", v as CreateIngredientInput["unit"])}
          >
            <SelectTrigger id="unit" className="mt-1">
              <SelectValue placeholder="Select unit…" />
            </SelectTrigger>
            <SelectContent>
              {MEASUREMENT_UNITS.map((u) => (
                <SelectItem key={u} value={u}>
                  {UNIT_LABELS[u]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {fieldError("unit")}
        </div>

        <div className="sm:col-span-2">
          <Label htmlFor="costPerUnit">Cost per unit (₹) *</Label>
          <Input
            id="costPerUnit"
            type="number"
            step="0.0001"
            min="0"
            placeholder="0.0000"
            className="mt-1"
            {...register("costPerUnit")}
          />
          {fieldError("costPerUnit")}

          {/* Purchase price calculator — populates costPerUnit automatically */}
          <div className="mt-3 rounded-lg border border-dashed bg-muted/40 px-4 py-3">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Calculator className="h-3.5 w-3.5" />
              Purchase price calculator
              <span className="font-normal">(enter a purchase lot to calculate cost per unit)</span>
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1fr_1fr_auto]">
              <div>
                <Label htmlFor="calcQty" className="text-xs">
                  Purchase qty (
                  {selectedUnit ? (UNIT_ABBREV[selectedUnit] ?? selectedUnit) : "unit"})
                </Label>
                <Input
                  id="calcQty"
                  type="number"
                  step="0.001"
                  min="0.001"
                  placeholder="e.g. 25"
                  className="mt-1 h-8 text-sm"
                  value={purchaseQty}
                  onChange={(e) => setPurchaseQty(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="calcPrice" className="text-xs">
                  Total purchase price (₹)
                </Label>
                <Input
                  id="calcPrice"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="e.g. 8.75"
                  className="mt-1 h-8 text-sm"
                  value={purchasePrice}
                  onChange={(e) => setPurchasePrice(e.target.value)}
                />
              </div>
              <div className="flex items-end">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={applyPurchaseCalculator}
                  disabled={!purchaseQty || !purchasePrice}
                >
                  Apply
                </Button>
              </div>
            </div>
            {purchaseQty &&
              purchasePrice &&
              parseFloat(purchaseQty) > 0 &&
              parseFloat(purchasePrice) > 0 && (
                <p className="mt-2 text-xs text-muted-foreground">
                  → ₹{(parseFloat(purchasePrice) / parseFloat(purchaseQty)).toFixed(4)} per{" "}
                  {selectedUnit ? (UNIT_ABBREV[selectedUnit] ?? selectedUnit) : "unit"}
                </p>
              )}
          </div>
        </div>

        <div>
          <Label htmlFor="lowStockThreshold">Low stock alert threshold</Label>
          <Input
            id="lowStockThreshold"
            type="number"
            step="0.001"
            min="0"
            placeholder="0"
            className="mt-1"
            {...register("lowStockThreshold")}
          />
          <p className="mt-1 text-xs text-muted-foreground">
            Alert shown when stock falls at or below this level
          </p>
          {fieldError("lowStockThreshold")}
        </div>

        {/* Current stock only on create */}
        {!isEdit && (
          <div>
            <Label htmlFor="currentStock">Opening stock</Label>
            <Input
              id="currentStock"
              type="number"
              step="0.001"
              min="0"
              placeholder="0"
              className="mt-1"
              {...register("currentStock")}
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Initial quantity on hand. Recorded as an opening stock transaction.
            </p>
            {fieldError("currentStock")}
          </div>
        )}
      </div>

      <Separator />

      {/* Supplier */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="supplierId">Supplier</Label>
          <Select
            value={selectedSupplier ?? ""}
            onValueChange={(v) => setValue("supplierId", v === "none" ? "" : v)}
          >
            <SelectTrigger id="supplierId" className="mt-1">
              <SelectValue placeholder="No supplier selected" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No supplier</SelectItem>
              {suppliers.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {fieldError("supplierId")}
        </div>
      </div>

      {/* Submission */}
      <div className="flex items-center gap-3 pt-2">
        <SubmitButton isPending={isPending}>
          {isEdit ? "Save changes" : "Create ingredient"}
        </SubmitButton>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push(isEdit ? `/inventory/${ingredient!.id}` : "/inventory")}
        >
          Cancel
        </Button>
      </div>
    </form>
  )
}
