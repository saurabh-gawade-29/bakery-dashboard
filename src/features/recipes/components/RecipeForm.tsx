"use client"

import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "@/components/ui/separator"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { SubmitButton } from "@/components/forms/SubmitButton"
import { useServerAction } from "@/hooks/use-server-action"
import { formatCurrency } from "@/lib/utils/currency"
import { computeRecipeCost, type CostSettings } from "@/features/recipes/lib/recipe.calculations"
import {
  CreateRecipeSchema,
  UpdateRecipeSchema,
  CAKE_TYPES,
  FLAVORS,
  SHAPES,
  SIZES,
  DECORATION_TYPES,
  YIELD_UNITS,
  type CreateRecipeInput,
  type UpdateRecipeInput,
} from "@/features/recipes/schemas/recipe.schema"
import { createRecipeAction, updateRecipeAction } from "@/features/recipes/actions/recipe.actions"
import { IngredientRows } from "@/features/recipes/components/IngredientRows"
import type { RecipeDetail } from "@/server/repositories/recipe.repository"
import type { IngredientOption } from "@/server/repositories/recipe.repository"

// ─── Props ────────────────────────────────────────────────────────

type FormMode = "create" | "edit"

interface RecipeFormProps {
  mode: FormMode
  recipe?: RecipeDetail
  ingredientOptions: IngredientOption[]
  costSettings: CostSettings
}

// ─── Select field helper ──────────────────────────────────────────

function OptionSelect({
  value,
  options,
  placeholder,
  onValueChange,
}: {
  value: string
  options: readonly string[]
  placeholder: string
  onValueChange: (v: string) => void
}) {
  return (
    <Select
      value={value || "__none__"}
      onValueChange={(v) => onValueChange(v === "__none__" ? "" : v)}
    >
      <SelectTrigger className="mt-1">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="__none__">{placeholder}</SelectItem>
        {options.map((o) => (
          <SelectItem key={o} value={o}>
            {o}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

// ─── Live cost preview (inline, driven by watch) ──────────────────

function CostPreview({
  values,
  ingredientOptions,
  costSettings,
}: {
  values: Partial<CreateRecipeInput>
  ingredientOptions: IngredientOption[]
  costSettings: CostSettings
}) {
  const optById = (id: string) => ingredientOptions.find((o) => o.id === id)

  const ingredientLines = (values.ingredients ?? [])
    .filter((ri) => ri.ingredientId && ri.quantity > 0)
    .map((ri) => {
      const opt = optById(ri.ingredientId)
      if (!opt) return null
      return {
        ingredientId: ri.ingredientId,
        name: opt.name,
        quantity: Number(ri.quantity),
        unit: opt.unit,
        costPerUnit: opt.costPerUnit,
      }
    })
    .filter(Boolean) as Parameters<typeof computeRecipeCost>[1]

  const breakdown = computeRecipeCost(
    {
      estimatedLaborMinutes: Number(values.estimatedLaborMinutes ?? 0),
      decorationCost: values.decorationCost != null ? Number(values.decorationCost) : null,
      packagingCost: values.packagingCost != null ? Number(values.packagingCost) : null,
      utilitiesCost: values.utilitiesCost != null ? Number(values.utilitiesCost) : null,
      overheadCost: values.overheadCost != null ? Number(values.overheadCost) : null,
      targetMarginPct: values.targetMarginPct != null ? Number(values.targetMarginPct) : null,
      targetMarkupPct: values.targetMarkupPct != null ? Number(values.targetMarkupPct) : null,
    },
    ingredientLines,
    costSettings
  )

  const {
    totalProductionCost,
    recommendedPriceMargin,
    recommendedPriceMarkup,
    targetMarginPct,
    targetMarkupPct,
  } = breakdown

  if (totalProductionCost === 0) return null

  return (
    <div className="rounded-lg border border-dashed bg-muted/30 p-4">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        Live cost preview
      </p>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-4">
        <div>
          <p className="text-xs text-muted-foreground">Ingredients</p>
          <p className="font-medium">{formatCurrency(breakdown.ingredientCost)}</p>
        </div>
        {breakdown.laborCost > 0 && (
          <div>
            <p className="text-xs text-muted-foreground">Labour</p>
            <p className="font-medium">{formatCurrency(breakdown.laborCost)}</p>
          </div>
        )}
        <div>
          <p className="text-xs text-muted-foreground">Total cost</p>
          <p className="font-bold">{formatCurrency(totalProductionCost)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Rec. price ({targetMarginPct}% margin)</p>
          <p className="font-bold text-emerald-600 dark:text-emerald-400">
            {formatCurrency(recommendedPriceMargin)}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Rec. price ({targetMarkupPct}% markup)</p>
          <p className="font-medium text-blue-600 dark:text-blue-400">
            {formatCurrency(recommendedPriceMarkup)}
          </p>
        </div>
      </div>
    </div>
  )
}

// ─── Main form ────────────────────────────────────────────────────

export function RecipeForm({ mode, recipe, ingredientOptions, costSettings }: RecipeFormProps) {
  const router = useRouter()
  const isEdit = mode === "edit"

  // ── Server action wiring ───────────────────────────────────────

  const createAction = useServerAction(createRecipeAction, {
    onSuccess: ({ id }) => {
      toast.success("Recipe created")
      router.push(`/recipes/${id}`)
    },
    onError: (err) => toast.error(err),
  })

  const updateAction = useServerAction(
    (input: UpdateRecipeInput) => updateRecipeAction(recipe!.id, input),
    {
      onSuccess: () => {
        toast.success("Recipe updated")
        router.push(`/recipes/${recipe!.id}`)
      },
      onError: (err) => toast.error(err),
    }
  )

  const isPending = isEdit ? updateAction.isPending : createAction.isPending

  // ── Form setup ────────────────────────────────────────────────

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    control,
    formState: { errors },
  } = useForm<CreateRecipeInput>({
    resolver: zodResolver(isEdit ? UpdateRecipeSchema : CreateRecipeSchema),
    defaultValues: recipe
      ? {
          name: recipe.name,
          description: recipe.description ?? "",
          category: recipe.category ?? "",
          notes: recipe.notes ?? "",
          cakeType: recipe.cakeType ?? "",
          flavor: recipe.flavor ?? "",
          size: recipe.size ?? "",
          shape: recipe.shape ?? "",
          layers: recipe.layers ?? undefined,
          servings: recipe.servings ?? undefined,
          decorationType: recipe.decorationType ?? "",
          yieldQuantity: recipe.yieldQuantity,
          yieldUnit: recipe.yieldUnit,
          estimatedLaborMinutes: recipe.estimatedLaborMinutes,
          decorationCost: recipe.decorationCost ?? undefined,
          packagingCost: recipe.packagingCost ?? undefined,
          utilitiesCost: recipe.utilitiesCost ?? undefined,
          overheadCost: recipe.overheadCost ?? undefined,
          targetMarginPct: recipe.targetMarginPct ?? 30,
          targetMarkupPct: recipe.targetMarkupPct ?? 40,
          ingredients: recipe.ingredients.map((ri) => ({
            ingredientId: ri.ingredientId,
            quantity: ri.quantity,
            unit: ri.unit,
            notes: ri.notes ?? "",
          })),
        }
      : {
          estimatedLaborMinutes: 0,
          targetMarginPct: 30,
          targetMarkupPct: 40,
          ingredients: [],
        },
  })

  const allValues = watch()

  // ── Field error helper ────────────────────────────────────────

  function err(name: keyof CreateRecipeInput) {
    const e = errors[name]
    return e ? <p className="mt-1 text-xs text-destructive">{e.message as string}</p> : null
  }

  // ── Submit ────────────────────────────────────────────────────

  async function onSubmit(data: CreateRecipeInput) {
    if (isEdit) {
      await updateAction.execute(data as UpdateRecipeInput)
    } else {
      await createAction.execute(data)
    }
  }

  // Labour cost preview
  const laborMins = Number(watch("estimatedLaborMinutes") ?? 0)
  const laborCostPreview = Math.round((laborMins / 60) * costSettings.hourlyLaborRate * 100) / 100

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
      {/* ── Section 1: Basic info ──────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Basic information</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="name">Recipe name *</Label>
            <Input
              id="name"
              placeholder="e.g. Classic Victoria Sponge"
              className="mt-1"
              {...register("name")}
            />
            {err("name")}
          </div>

          <div>
            <Label htmlFor="category">Category</Label>
            <Input
              id="category"
              placeholder="e.g. Wedding, Birthday…"
              className="mt-1"
              {...register("category")}
            />
            {err("category")}
          </div>

          <div />

          <div className="sm:col-span-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              rows={2}
              placeholder="Brief description…"
              className="mt-1 resize-none"
              {...register("description")}
            />
            {err("description")}
          </div>

          <div className="sm:col-span-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              rows={3}
              placeholder="Method notes, tips, variations…"
              className="mt-1 resize-none"
              {...register("notes")}
            />
          </div>
        </CardContent>
      </Card>

      {/* ── Section 2: Cake details ───────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Cake details</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <Label>Cake type</Label>
            <OptionSelect
              value={watch("cakeType") ?? ""}
              options={CAKE_TYPES}
              placeholder="Select type…"
              onValueChange={(v) => setValue("cakeType", v)}
            />
          </div>

          <div>
            <Label>Flavour</Label>
            <OptionSelect
              value={watch("flavor") ?? ""}
              options={FLAVORS}
              placeholder="Select flavour…"
              onValueChange={(v) => setValue("flavor", v)}
            />
          </div>

          <div>
            <Label>Decoration style</Label>
            <OptionSelect
              value={watch("decorationType") ?? ""}
              options={DECORATION_TYPES}
              placeholder="Select decoration…"
              onValueChange={(v) => setValue("decorationType", v)}
            />
          </div>

          <div>
            <Label>Size</Label>
            <OptionSelect
              value={watch("size") ?? ""}
              options={SIZES}
              placeholder="Select size…"
              onValueChange={(v) => setValue("size", v)}
            />
          </div>

          <div>
            <Label>Shape</Label>
            <OptionSelect
              value={watch("shape") ?? ""}
              options={SHAPES}
              placeholder="Select shape…"
              onValueChange={(v) => setValue("shape", v)}
            />
          </div>

          <div />

          <div>
            <Label htmlFor="layers">Layers</Label>
            <Input
              id="layers"
              type="number"
              min="0"
              max="20"
              placeholder="e.g. 2"
              className="mt-1"
              {...register("layers")}
            />
            {err("layers")}
          </div>

          <div>
            <Label htmlFor="servings">Servings</Label>
            <Input
              id="servings"
              type="number"
              min="0"
              max="500"
              placeholder="e.g. 12"
              className="mt-1"
              {...register("servings")}
            />
            {err("servings")}
          </div>
        </CardContent>
      </Card>

      {/* ── Section 3: Yield ──────────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Yield</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="yieldQuantity">Yield quantity *</Label>
            <Input
              id="yieldQuantity"
              type="number"
              step="0.001"
              min="0.001"
              placeholder="e.g. 12"
              className="mt-1"
              {...register("yieldQuantity")}
            />
            {err("yieldQuantity")}
          </div>

          <div>
            <Label>Yield unit *</Label>
            <OptionSelect
              value={watch("yieldUnit") ?? ""}
              options={YIELD_UNITS}
              placeholder="Select unit…"
              onValueChange={(v) => setValue("yieldUnit", v)}
            />
            {err("yieldUnit")}
          </div>
        </CardContent>
      </Card>

      {/* ── Section 4: Ingredients ────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Ingredients</CardTitle>
        </CardHeader>
        <CardContent>
          <IngredientRows
            control={control}
            watch={watch}
            setValue={setValue}
            ingredientOptions={ingredientOptions}
            error={errors.ingredients?.message ?? errors.ingredients?.root?.message}
          />
        </CardContent>
      </Card>

      {/* ── Section 5: Production costs ───────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Production costs</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Labour */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="estimatedLaborMinutes">Labour time (minutes)</Label>
              <Input
                id="estimatedLaborMinutes"
                type="number"
                min="0"
                max="2880"
                placeholder="e.g. 90"
                className="mt-1"
                {...register("estimatedLaborMinutes")}
              />
              {costSettings.hourlyLaborRate > 0 && laborMins > 0 && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Labour cost: {formatCurrency(laborCostPreview)} (at{" "}
                  {formatCurrency(costSettings.hourlyLaborRate)}/hr)
                </p>
              )}
              {err("estimatedLaborMinutes")}
            </div>
          </div>

          <Separator />

          {/* Other costs */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <Label htmlFor="decorationCost">Decoration cost (₹)</Label>
              <Input
                id="decorationCost"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                className="mt-1"
                {...register("decorationCost")}
              />
              {err("decorationCost")}
            </div>

            <div>
              <Label htmlFor="packagingCost">Packaging cost (₹)</Label>
              <Input
                id="packagingCost"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                className="mt-1"
                {...register("packagingCost")}
              />
              {err("packagingCost")}
            </div>

            <div>
              <Label htmlFor="utilitiesCost">Utilities cost (₹)</Label>
              <Input
                id="utilitiesCost"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                className="mt-1"
                {...register("utilitiesCost")}
              />
              {err("utilitiesCost")}
            </div>

            <div>
              <Label htmlFor="overheadCost">Overhead cost (₹)</Label>
              <Input
                id="overheadCost"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                className="mt-1"
                {...register("overheadCost")}
              />
              {err("overheadCost")}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── Section 6: Pricing targets ────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Pricing targets</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="targetMarginPct">Target profit margin (%)</Label>
            <Input
              id="targetMarginPct"
              type="number"
              step="0.1"
              min="0"
              max="99"
              placeholder="30"
              className="mt-1"
              {...register("targetMarginPct")}
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Recommended price = total cost ÷ (1 − margin%)
            </p>
            {err("targetMarginPct")}
          </div>

          <div>
            <Label htmlFor="targetMarkupPct">Target markup (%)</Label>
            <Input
              id="targetMarkupPct"
              type="number"
              step="0.1"
              min="0"
              placeholder="40"
              className="mt-1"
              {...register("targetMarkupPct")}
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Recommended price = total cost × (1 + markup%)
            </p>
            {err("targetMarkupPct")}
          </div>
        </CardContent>
      </Card>

      {/* ── Live cost preview ──────────────────────────────────── */}
      <CostPreview
        values={allValues}
        ingredientOptions={ingredientOptions}
        costSettings={costSettings}
      />

      {/* ── Submit ─────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 pb-4">
        <SubmitButton isPending={isPending}>
          {isEdit ? "Save changes" : "Create recipe"}
        </SubmitButton>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push(isEdit ? `/recipes/${recipe!.id}` : "/recipes")}
        >
          Cancel
        </Button>
      </div>
    </form>
  )
}
