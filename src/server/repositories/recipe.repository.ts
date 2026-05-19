/**
 * recipe.repository.ts — All database access for Recipe and related entities
 *
 * Called by:
 *  - features/recipes/queries/recipe.queries.ts
 *  - features/recipes/actions/recipe.actions.ts
 *
 * Never import this from client components or pages.
 * All Decimal/Date values are serialized to number/string here.
 */

import { db } from "@/server/db"
import type { MeasurementUnit, Prisma } from "@prisma/client"

// ─── Serialized output types ──────────────────────────────────────

export type RecipeIngredientRow = {
  id: string
  ingredientId: string
  name: string
  unit: MeasurementUnit
  quantity: number
  costPerUnit: number
  subtotal: number
  notes: string | null
}

export type RecipeSummary = {
  id: string
  name: string
  description: string | null
  category: string | null
  cakeType: string | null
  flavor: string | null
  size: string | null
  shape: string | null
  layers: number | null
  servings: number | null
  decorationType: string | null
  yieldQuantity: number
  yieldUnit: string
  estimatedLaborMinutes: number
  isArchived: boolean
  version: number
  ingredientCount: number
  createdAt: string
  updatedAt: string
}

export type RecipeDetail = Omit<RecipeSummary, "ingredientCount"> & {
  notes: string | null
  decorationCost: number | null
  packagingCost: number | null
  utilitiesCost: number | null
  overheadCost: number | null
  targetMarginPct: number | null
  targetMarkupPct: number | null
  ingredients: RecipeIngredientRow[]
}

// ─── Ingredient option type for form dropdowns ────────────────────

export type IngredientOption = {
  id: string
  name: string
  unit: MeasurementUnit
  costPerUnit: number
  currentStock: number
  isActive: boolean
  category: string | null
}

// ─── Prisma select shapes ─────────────────────────────────────────

const RECIPE_SUMMARY_SELECT = {
  id: true,
  name: true,
  description: true,
  category: true,
  cakeType: true,
  flavor: true,
  size: true,
  shape: true,
  layers: true,
  servings: true,
  decorationType: true,
  yieldQuantity: true,
  yieldUnit: true,
  estimatedLaborMinutes: true,
  isArchived: true,
  version: true,
  createdAt: true,
  updatedAt: true,
  _count: { select: { ingredients: true } },
} satisfies Prisma.RecipeSelect

const RECIPE_DETAIL_SELECT = {
  ...RECIPE_SUMMARY_SELECT,
  notes: true,
  decorationCost: true,
  packagingCost: true,
  utilitiesCost: true,
  overheadCost: true,
  targetMarginPct: true,
  targetMarkupPct: true,
  ingredients: {
    select: {
      id: true,
      ingredientId: true,
      quantity: true,
      unit: true,
      notes: true,
      ingredient: {
        select: { name: true, costPerUnit: true },
      },
    },
    orderBy: { ingredient: { name: "asc" } },
  },
} satisfies Prisma.RecipeSelect

// ─── Serializers ──────────────────────────────────────────────────

function serializeSummary(
  r: Prisma.RecipeGetPayload<{ select: typeof RECIPE_SUMMARY_SELECT }>
): RecipeSummary {
  return {
    id: r.id,
    name: r.name,
    description: r.description,
    category: r.category,
    cakeType: r.cakeType,
    flavor: r.flavor,
    size: r.size,
    shape: r.shape,
    layers: r.layers,
    servings: r.servings,
    decorationType: r.decorationType,
    yieldQuantity: Number(r.yieldQuantity),
    yieldUnit: r.yieldUnit,
    estimatedLaborMinutes: r.estimatedLaborMinutes,
    isArchived: r.isArchived,
    version: r.version,
    ingredientCount: r._count.ingredients,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  }
}

function serializeDetail(
  r: Prisma.RecipeGetPayload<{ select: typeof RECIPE_DETAIL_SELECT }>
): RecipeDetail {
  const ingredients: RecipeIngredientRow[] = r.ingredients.map((ri) => {
    const qty = Number(ri.quantity)
    const cost = Number(ri.ingredient.costPerUnit)
    return {
      id: ri.id,
      ingredientId: ri.ingredientId,
      name: ri.ingredient.name,
      unit: ri.unit,
      quantity: qty,
      costPerUnit: cost,
      subtotal: Math.round(qty * cost * 100) / 100,
      notes: ri.notes,
    }
  })

  return {
    id: r.id,
    name: r.name,
    description: r.description,
    category: r.category,
    cakeType: r.cakeType,
    flavor: r.flavor,
    size: r.size,
    shape: r.shape,
    layers: r.layers,
    servings: r.servings,
    decorationType: r.decorationType,
    yieldQuantity: Number(r.yieldQuantity),
    yieldUnit: r.yieldUnit,
    estimatedLaborMinutes: r.estimatedLaborMinutes,
    isArchived: r.isArchived,
    version: r.version,
    notes: r.notes,
    decorationCost: r.decorationCost !== null ? Number(r.decorationCost) : null,
    packagingCost: r.packagingCost !== null ? Number(r.packagingCost) : null,
    utilitiesCost: r.utilitiesCost !== null ? Number(r.utilitiesCost) : null,
    overheadCost: r.overheadCost !== null ? Number(r.overheadCost) : null,
    targetMarginPct: r.targetMarginPct !== null ? Number(r.targetMarginPct) : null,
    targetMarkupPct: r.targetMarkupPct !== null ? Number(r.targetMarkupPct) : null,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
    ingredients,
  }
}

// ─── Create/update data shape ─────────────────────────────────────

type RecipeWriteData = {
  name: string
  description?: string | null
  category?: string | null
  notes?: string | null
  cakeType?: string | null
  flavor?: string | null
  size?: string | null
  shape?: string | null
  layers?: number | null
  servings?: number | null
  decorationType?: string | null
  yieldQuantity: number
  yieldUnit: string
  estimatedLaborMinutes: number
  decorationCost?: number | null
  packagingCost?: number | null
  utilitiesCost?: number | null
  overheadCost?: number | null
  targetMarginPct?: number | null
  targetMarkupPct?: number | null
}

type IngredientLineInput = {
  ingredientId: string
  quantity: number
  unit: MeasurementUnit
  notes?: string | null
}

// ─────────────────────────────────────────────────────────────────
// Repository
// ─────────────────────────────────────────────────────────────────

export const recipeRepository = {
  // ── List ───────────────────────────────────────────────────────

  async findMany({ includeArchived = false }: { includeArchived?: boolean } = {}): Promise<
    RecipeSummary[]
  > {
    const rows = await db.recipe.findMany({
      where: includeArchived ? undefined : { isArchived: false },
      select: RECIPE_SUMMARY_SELECT,
      orderBy: { name: "asc" },
    })
    return rows.map(serializeSummary)
  },

  // ── Detail ─────────────────────────────────────────────────────

  async findById(id: string): Promise<RecipeDetail | null> {
    const row = await db.recipe.findUnique({
      where: { id },
      select: RECIPE_DETAIL_SELECT,
    })
    return row ? serializeDetail(row) : null
  },

  // ── Categories ─────────────────────────────────────────────────

  async getCategories(): Promise<string[]> {
    const rows = await db.recipe.findMany({
      where: { isArchived: false, category: { not: null } },
      select: { category: true },
      distinct: ["category"],
      orderBy: { category: "asc" },
    })
    return rows.map((r) => r.category!).filter(Boolean)
  },

  // ── Ingredient options for form dropdowns ──────────────────────

  async getIngredientOptions(): Promise<IngredientOption[]> {
    const rows = await db.ingredient.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        unit: true,
        costPerUnit: true,
        currentStock: true,
        category: true,
      },
      orderBy: { name: "asc" },
    })
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      unit: r.unit,
      costPerUnit: Number(r.costPerUnit),
      currentStock: Number(r.currentStock),
      isActive: true,
      category: r.category,
    }))
  },

  // ── Create ─────────────────────────────────────────────────────

  async create(
    data: RecipeWriteData,
    ingredientLines: IngredientLineInput[]
  ): Promise<RecipeDetail> {
    const recipe = await db.$transaction(async (tx) => {
      const created = await tx.recipe.create({
        data: {
          name: data.name,
          description: data.description ?? null,
          category: data.category ?? null,
          notes: data.notes ?? null,
          cakeType: data.cakeType ?? null,
          flavor: data.flavor ?? null,
          size: data.size ?? null,
          shape: data.shape ?? null,
          layers: data.layers ?? null,
          servings: data.servings ?? null,
          decorationType: data.decorationType ?? null,
          yieldQuantity: data.yieldQuantity,
          yieldUnit: data.yieldUnit,
          estimatedLaborMinutes: data.estimatedLaborMinutes,
          decorationCost: data.decorationCost ?? null,
          packagingCost: data.packagingCost ?? null,
          utilitiesCost: data.utilitiesCost ?? null,
          overheadCost: data.overheadCost ?? null,
          targetMarginPct: data.targetMarginPct ?? null,
          targetMarkupPct: data.targetMarkupPct ?? null,
          ingredients: {
            createMany: {
              data: ingredientLines.map((l) => ({
                ingredientId: l.ingredientId,
                quantity: l.quantity,
                unit: l.unit,
                notes: l.notes ?? null,
              })),
            },
          },
        },
        select: RECIPE_DETAIL_SELECT,
      })
      return created
    })
    return serializeDetail(recipe)
  },

  // ── Update (replace all ingredients atomically) ────────────────

  async update(
    id: string,
    data: Partial<RecipeWriteData>,
    ingredientLines: IngredientLineInput[]
  ): Promise<RecipeDetail> {
    const recipe = await db.$transaction(async (tx) => {
      // Replace ingredient list
      await tx.recipeIngredient.deleteMany({ where: { recipeId: id } })

      const updated = await tx.recipe.update({
        where: { id },
        data: {
          ...Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v ?? null])),
          version: { increment: 1 },
          ingredients: {
            createMany: {
              data: ingredientLines.map((l) => ({
                ingredientId: l.ingredientId,
                quantity: l.quantity,
                unit: l.unit,
                notes: l.notes ?? null,
              })),
            },
          },
        },
        select: RECIPE_DETAIL_SELECT,
      })
      return updated
    })
    return serializeDetail(recipe)
  },

  // ── Archive / restore ──────────────────────────────────────────

  async softDelete(id: string): Promise<void> {
    await db.recipe.update({ where: { id }, data: { isArchived: true } })
  },

  async restore(id: string): Promise<void> {
    await db.recipe.update({ where: { id }, data: { isArchived: false } })
  },

  // ── Guards ─────────────────────────────────────────────────────

  async isNameTaken(name: string, excludeId?: string): Promise<boolean> {
    const count = await db.recipe.count({
      where: {
        name: { equals: name },
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
    })
    return count > 0
  },

  async isUsedInProductVariants(id: string): Promise<boolean> {
    const count = await db.productVariant.count({
      where: { recipeId: id },
    })
    return count > 0
  },
}
