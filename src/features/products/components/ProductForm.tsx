"use client"

import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"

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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { SubmitButton } from "@/components/forms/SubmitButton"
import { useServerAction } from "@/hooks/use-server-action"
import { VariantRows } from "@/features/products/components/VariantRows"
import {
  CreateProductSchema,
  UpdateProductSchema,
  PRODUCT_CATEGORIES,
  type CreateProductInput,
  type UpdateProductInput,
} from "@/features/products/schemas/product.schema"
import {
  createProductAction,
  updateProductAction,
} from "@/features/products/actions/product.actions"
import type { ProductDetail } from "@/server/repositories/product.repository"
import type { RecipeOption } from "@/server/repositories/product.repository"

// ─── Props ────────────────────────────────────────────────────────

type FormMode = "create" | "edit"

interface ProductFormProps {
  mode: FormMode
  product?: ProductDetail
  recipeOptions: RecipeOption[]
}

// ─── Component ────────────────────────────────────────────────────

export function ProductForm({ mode, product, recipeOptions }: ProductFormProps) {
  const router = useRouter()
  const isEdit = mode === "edit"

  const createAction = useServerAction(createProductAction, {
    onSuccess: ({ id }) => {
      toast.success("Product created")
      router.push(`/products/${id}`)
    },
    onError: (err) => toast.error(err),
  })

  const updateAction = useServerAction(
    (input: UpdateProductInput) => updateProductAction(product!.id, input),
    {
      onSuccess: () => {
        toast.success("Product updated")
        router.push(`/products/${product!.id}`)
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
  } = useForm<CreateProductInput>({
    resolver: zodResolver(isEdit ? UpdateProductSchema : CreateProductSchema),
    defaultValues: product
      ? {
          name: product.name,
          description: product.description ?? "",
          category: product.category ?? "",
          imageUrl: product.imageUrl ?? "",
          tags: product.tags,
          isActive: product.isActive,
          variants: product.variants.map((v) => ({
            label: v.label,
            description: v.description ?? "",
            flavor: v.flavor ?? "",
            size: v.size ?? "",
            sku: v.sku ?? "",
            recipeId: v.recipeId ?? "",
            recipeMultiplier: v.recipeMultiplier,
            pricingMode: v.pricingMode,
            markupPct: v.markupPct ?? 40,
            targetMarginPct: v.targetMarginPct ?? 30,
            manualPrice: v.manualPrice ?? undefined,
            isActive: v.isActive,
            sortOrder: v.sortOrder,
          })),
        }
      : {
          isActive: true,
          variants: [
            {
              label: "",
              pricingMode: "MARKUP",
              markupPct: 40,
              targetMarginPct: 30,
              recipeMultiplier: 1,
              isActive: true,
              sortOrder: 0,
            },
          ],
        },
  })

  const categoryVal = watch("category") ?? ""

  async function onSubmit(data: CreateProductInput) {
    if (isEdit) {
      await updateAction.execute(data as UpdateProductInput)
    } else {
      await createAction.execute(data)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
      {/* ── Section 1: Basic info ──────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Basic information</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="name">Product name *</Label>
            <Input
              id="name"
              placeholder="e.g. Classic Victoria Sponge"
              className="mt-1"
              {...register("name")}
            />
            {errors.name && <p className="mt-1 text-xs text-destructive">{errors.name.message}</p>}
          </div>

          <div>
            <Label>Category</Label>
            <Select
              value={categoryVal || "__none__"}
              onValueChange={(v) => setValue("category", v === "__none__" ? "" : v)}
            >
              <SelectTrigger className="mt-1">
                <SelectValue placeholder="Select category…" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">— None —</SelectItem>
                {PRODUCT_CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="imageUrl">Image URL</Label>
            <Input
              id="imageUrl"
              type="url"
              placeholder="https://…"
              className="mt-1"
              {...register("imageUrl")}
            />
            {errors.imageUrl && (
              <p className="mt-1 text-xs text-destructive">{errors.imageUrl.message}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              rows={3}
              placeholder="Describe this product…"
              className="mt-1 resize-none"
              {...register("description")}
            />
          </div>

          <div className="flex items-center gap-2 sm:col-span-2">
            <input
              type="checkbox"
              id="isActive"
              className="h-4 w-4 rounded border-input accent-primary"
              {...register("isActive")}
            />
            <label htmlFor="isActive" className="text-sm">
              Active (visible in order creation and catalog)
            </label>
          </div>
        </CardContent>
      </Card>

      {/* ── Section 2: Variants ────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Variants</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="mb-4 text-sm text-muted-foreground">
            Each variant can link to a recipe and has its own pricing mode. Multiple variants let
            you offer different sizes, flavours, or configurations of the same product.
          </p>
          <VariantRows
            control={control}
            watch={watch}
            setValue={setValue}
            recipeOptions={recipeOptions}
            error={
              typeof errors.variants?.message === "string" ? errors.variants.message : undefined
            }
          />
        </CardContent>
      </Card>

      {/* ── Submit ─────────────────────────────────────────── */}
      <div className="flex items-center gap-3 pb-4">
        <SubmitButton isPending={isPending}>
          {isEdit ? "Save changes" : "Create product"}
        </SubmitButton>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push(isEdit ? `/products/${product!.id}` : "/products")}
        >
          Cancel
        </Button>
      </div>
    </form>
  )
}
