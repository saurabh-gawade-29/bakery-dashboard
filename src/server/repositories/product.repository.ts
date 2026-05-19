/**
 * product.repository.ts — All database access for Products and ProductVariants
 *
 * Called by:
 *  - features/products/queries/product.queries.ts
 *  - features/products/actions/product.actions.ts
 *
 * Never import this from client components or pages.
 * All Decimal/Date values are serialized to number/string here.
 */

import { db } from "@/server/db"
import type { PricingMode, Prisma } from "@prisma/client"
import { computeRecipeCost } from "@/features/recipes/lib/recipe.calculations"

// ─── Serialized output types ──────────────────────────────────────

export type VariantSummary = {
  id: string
  label: string
  description: string | null
  flavor: string | null
  size: string | null
  sku: string | null
  pricingMode: PricingMode
  markupPct: number | null
  targetMarginPct: number | null
  manualPrice: number | null
  recipeMultiplier: number
  isActive: boolean
  sortOrder: number
  recipeId: string | null
  recipeName: string | null
  recipeCost: number | null // total production cost * multiplier
  computedPrice: number | null // selling price derived from pricing mode
  createdAt: string
  updatedAt: string
}

export type ProductSummary = {
  id: string
  name: string
  description: string | null
  category: string | null
  imageUrl: string | null
  tags: string[]
  isActive: boolean
  isArchived: boolean
  sortOrder: number
  variantCount: number
  activeVariantCount: number
  priceRange: { min: number; max: number } | null
  createdAt: string
  updatedAt: string
}

export type ProductDetail = Omit<
  ProductSummary,
  "variantCount" | "activeVariantCount" | "priceRange"
> & {
  variants: VariantSummary[]
}

export type RecipeOption = {
  id: string
  name: string
  category: string | null
  yieldQuantity: number
  yieldUnit: string
  totalCost: number
}

export type VariantWriteData = {
  label: string
  description: string | null
  flavor: string | null
  size: string | null
  sku: string | null
  recipeId: string | null
  recipeMultiplier: number
  pricingMode: PricingMode
  markupPct: number | null
  targetMarginPct: number | null
  manualPrice: number | null
  isActive: boolean
  sortOrder: number
}

export type ProductWriteData = {
  name: string
  description: string | null
  category: string | null
  imageUrl: string | null
  tags: string[]
  isActive: boolean
}

// ─── Internal Prisma select for variants with recipe cost data ─────

const VARIANT_SELECT_WITH_RECIPE = {
  id: true,
  label: true,
  description: true,
  flavor: true,
  size: true,
  sku: true,
  pricingMode: true,
  markupPct: true,
  targetMarginPct: true,
  manualPrice: true,
  recipeMultiplier: true,
  isActive: true,
  sortOrder: true,
  createdAt: true,
  updatedAt: true,
  recipe: {
    select: {
      id: true,
      name: true,
      estimatedLaborMinutes: true,
      decorationCost: true,
      packagingCost: true,
      utilitiesCost: true,
      overheadCost: true,
      targetMarginPct: true,
      targetMarkupPct: true,
      ingredients: {
        select: {
          quantity: true,
          unit: true,
          ingredient: {
            select: { id: true, name: true, unit: true, costPerUnit: true },
          },
        },
      },
    },
  },
} satisfies Prisma.ProductVariantSelect

type RawVariant = Prisma.ProductVariantGetPayload<{ select: typeof VARIANT_SELECT_WITH_RECIPE }>

// ─── Helpers ──────────────────────────────────────────────────────

const round2 = (v: number) => Math.round(v * 100) / 100

function computeVariantPrice(
  variant: RawVariant,
  hourlyLaborRate: number
): { recipeCost: number | null; computedPrice: number | null } {
  if (!variant.recipe) return { recipeCost: null, computedPrice: null }

  const recipe = variant.recipe
  const breakdown = computeRecipeCost(
    {
      estimatedLaborMinutes: recipe.estimatedLaborMinutes,
      decorationCost: recipe.decorationCost ? Number(recipe.decorationCost) : null,
      packagingCost: recipe.packagingCost ? Number(recipe.packagingCost) : null,
      utilitiesCost: recipe.utilitiesCost ? Number(recipe.utilitiesCost) : null,
      overheadCost: recipe.overheadCost ? Number(recipe.overheadCost) : null,
      targetMarginPct: recipe.targetMarginPct ? Number(recipe.targetMarginPct) : null,
      targetMarkupPct: recipe.targetMarkupPct ? Number(recipe.targetMarkupPct) : null,
    },
    recipe.ingredients.map((ri) => ({
      ingredientId: ri.ingredient.id,
      name: ri.ingredient.name,
      quantity: Number(ri.quantity),
      unit: ri.ingredient.unit,
      costPerUnit: Number(ri.ingredient.costPerUnit),
    })),
    { hourlyLaborRate }
  )

  const multiplier = Number(variant.recipeMultiplier)
  const recipeCost = round2(breakdown.totalProductionCost * multiplier)

  let computedPrice: number | null = null
  if (variant.pricingMode === "MANUAL") {
    computedPrice = variant.manualPrice ? round2(Number(variant.manualPrice)) : null
  } else if (variant.pricingMode === "MARKUP") {
    const pct = variant.markupPct != null ? Number(variant.markupPct) : 40
    computedPrice = round2(recipeCost * (1 + pct / 100))
  } else if (variant.pricingMode === "MARGIN") {
    const pct = variant.targetMarginPct != null ? Number(variant.targetMarginPct) : 30
    const safePct = Math.min(Math.max(pct, 0), 99.99)
    computedPrice = round2(recipeCost / (1 - safePct / 100))
  }

  return { recipeCost, computedPrice }
}

function serializeVariant(raw: RawVariant, hourlyLaborRate: number): VariantSummary {
  const { recipeCost, computedPrice } = computeVariantPrice(raw, hourlyLaborRate)
  return {
    id: raw.id,
    label: raw.label,
    description: raw.description,
    flavor: raw.flavor,
    size: raw.size,
    sku: raw.sku,
    pricingMode: raw.pricingMode,
    markupPct: raw.markupPct ? Number(raw.markupPct) : null,
    targetMarginPct: raw.targetMarginPct ? Number(raw.targetMarginPct) : null,
    manualPrice: raw.manualPrice ? Number(raw.manualPrice) : null,
    recipeMultiplier: Number(raw.recipeMultiplier),
    isActive: raw.isActive,
    sortOrder: raw.sortOrder,
    recipeId: raw.recipe?.id ?? null,
    recipeName: raw.recipe?.name ?? null,
    recipeCost,
    computedPrice,
    createdAt: raw.createdAt.toISOString(),
    updatedAt: raw.updatedAt.toISOString(),
  }
}

// ─── Repository ───────────────────────────────────────────────────

async function getHourlyRate(): Promise<number> {
  const s = await db.businessSettings.findUnique({
    where: { id: "singleton" },
    select: { hourlyLaborRate: true },
  })
  return Number(s?.hourlyLaborRate ?? 0)
}

export const productRepository = {
  // ── findMany ────────────────────────────────────────────────────

  async findMany(opts?: { includeArchived?: boolean }): Promise<ProductSummary[]> {
    const hourlyRate = await getHourlyRate()

    const rows = await db.product.findMany({
      where: opts?.includeArchived ? undefined : { isArchived: false },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        description: true,
        category: true,
        imageUrl: true,
        tags: true,
        isActive: true,
        isArchived: true,
        sortOrder: true,
        createdAt: true,
        updatedAt: true,
        variants: {
          select: VARIANT_SELECT_WITH_RECIPE,
          orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
        },
      },
    })

    return rows.map((p) => {
      const variants = p.variants.map((v) => serializeVariant(v, hourlyRate))
      const prices = variants
        .filter((v) => v.isActive && v.computedPrice != null)
        .map((v) => v.computedPrice as number)

      return {
        id: p.id,
        name: p.name,
        description: p.description,
        category: p.category,
        imageUrl: p.imageUrl,
        tags: p.tags as string[],
        isActive: p.isActive,
        isArchived: p.isArchived,
        sortOrder: p.sortOrder,
        variantCount: p.variants.length,
        activeVariantCount: p.variants.filter((v) => v.isActive).length,
        priceRange:
          prices.length > 0 ? { min: Math.min(...prices), max: Math.max(...prices) } : null,
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString(),
      }
    })
  },

  // ── findById ────────────────────────────────────────────────────

  async findById(id: string): Promise<ProductDetail | null> {
    const hourlyRate = await getHourlyRate()

    const p = await db.product.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        description: true,
        category: true,
        imageUrl: true,
        tags: true,
        isActive: true,
        isArchived: true,
        sortOrder: true,
        createdAt: true,
        updatedAt: true,
        variants: {
          select: VARIANT_SELECT_WITH_RECIPE,
          orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
        },
      },
    })

    if (!p) return null

    return {
      id: p.id,
      name: p.name,
      description: p.description,
      category: p.category,
      imageUrl: p.imageUrl,
      tags: p.tags as string[],
      isActive: p.isActive,
      isArchived: p.isArchived,
      sortOrder: p.sortOrder,
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
      variants: p.variants.map((v) => serializeVariant(v, hourlyRate)),
    }
  },

  // ── getCategories ────────────────────────────────────────────────

  async getCategories(): Promise<string[]> {
    const rows = await db.product.findMany({
      where: { isArchived: false, category: { not: null } },
      select: { category: true },
      distinct: ["category"],
      orderBy: { category: "asc" },
    })
    return rows.map((r) => r.category as string)
  },

  // ── getActiveRecipes (for form dropdown) ─────────────────────────

  async getActiveRecipes(hourlyLaborRate?: number): Promise<RecipeOption[]> {
    const rate = hourlyLaborRate ?? (await getHourlyRate())

    const recipes = await db.recipe.findMany({
      where: { isArchived: false },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        category: true,
        yieldQuantity: true,
        yieldUnit: true,
        estimatedLaborMinutes: true,
        decorationCost: true,
        packagingCost: true,
        utilitiesCost: true,
        overheadCost: true,
        targetMarginPct: true,
        targetMarkupPct: true,
        ingredients: {
          select: {
            quantity: true,
            ingredient: {
              select: { id: true, name: true, unit: true, costPerUnit: true },
            },
          },
        },
      },
    })

    return recipes.map((r) => {
      const breakdown = computeRecipeCost(
        {
          estimatedLaborMinutes: r.estimatedLaborMinutes,
          decorationCost: r.decorationCost ? Number(r.decorationCost) : null,
          packagingCost: r.packagingCost ? Number(r.packagingCost) : null,
          utilitiesCost: r.utilitiesCost ? Number(r.utilitiesCost) : null,
          overheadCost: r.overheadCost ? Number(r.overheadCost) : null,
          targetMarginPct: r.targetMarginPct ? Number(r.targetMarginPct) : null,
          targetMarkupPct: r.targetMarkupPct ? Number(r.targetMarkupPct) : null,
        },
        r.ingredients.map((ri) => ({
          ingredientId: ri.ingredient.id,
          name: ri.ingredient.name,
          quantity: Number(ri.quantity),
          unit: ri.ingredient.unit,
          costPerUnit: Number(ri.ingredient.costPerUnit),
        })),
        { hourlyLaborRate: rate }
      )

      return {
        id: r.id,
        name: r.name,
        category: r.category,
        yieldQuantity: Number(r.yieldQuantity),
        yieldUnit: r.yieldUnit,
        totalCost: breakdown.totalProductionCost,
      }
    })
  },

  // ── create ───────────────────────────────────────────────────────

  async create(data: ProductWriteData, variants: VariantWriteData[]): Promise<ProductDetail> {
    const product = await db.product.create({
      data: {
        ...data,
        variants: {
          create: variants.map((v, i) => ({
            ...v,
            sortOrder: v.sortOrder ?? i,
          })),
        },
      },
      select: { id: true },
    })

    return (await productRepository.findById(product.id))!
  },

  // ── update ───────────────────────────────────────────────────────

  async update(
    id: string,
    data: Partial<ProductWriteData>,
    variants: VariantWriteData[]
  ): Promise<ProductDetail> {
    await db.$transaction([
      db.productVariant.deleteMany({ where: { productId: id } }),
      db.product.update({
        where: { id },
        data: {
          ...data,
          variants: {
            create: variants.map((v, i) => ({
              ...v,
              sortOrder: v.sortOrder ?? i,
            })),
          },
        },
      }),
    ])

    return (await productRepository.findById(id))!
  },

  // ── softDelete / restore ─────────────────────────────────────────

  async softDelete(id: string): Promise<void> {
    await db.product.update({
      where: { id },
      data: { isArchived: true, isActive: false },
    })
  },

  async restore(id: string): Promise<void> {
    await db.product.update({
      where: { id },
      data: { isArchived: false, isActive: true },
    })
  },

  // ── isNameTaken ──────────────────────────────────────────────────

  async isNameTaken(name: string, excludeId?: string): Promise<boolean> {
    const count = await db.product.count({
      where: {
        name: { equals: name },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    })
    return count > 0
  },

  // ── isUsedInOrders ───────────────────────────────────────────────

  async hasOrderItems(id: string): Promise<boolean> {
    const count = await db.orderItem.count({
      where: { productVariant: { productId: id } },
    })
    return count > 0
  },
}
