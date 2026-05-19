/**
 * recipe.calculations.ts — Pure cost calculation functions
 *
 * No database access, no side effects.
 * Safe to import from both server components and client components.
 */

// ─── Input types ──────────────────────────────────────────────────

export type IngredientLine = {
  ingredientId: string
  name: string
  quantity: number
  unit: string
  costPerUnit: number
}

export type RecipeForCalc = {
  estimatedLaborMinutes: number
  decorationCost: number | null
  packagingCost: number | null
  utilitiesCost: number | null
  overheadCost: number | null
  targetMarginPct: number | null
  targetMarkupPct: number | null
}

export type CostSettings = {
  hourlyLaborRate: number
}

// ─── Output types ─────────────────────────────────────────────────

export type IngredientCostLine = IngredientLine & {
  subtotal: number
}

export type RecipeCostBreakdown = {
  /** Per-ingredient lines with computed subtotals */
  ingredientLines: IngredientCostLine[]

  // Cost components
  ingredientCost: number
  laborCost: number
  decorationCost: number
  packagingCost: number
  utilitiesCost: number
  overheadCost: number
  totalProductionCost: number

  // Margin-based pricing (price = cost ÷ (1 − margin%))
  targetMarginPct: number
  recommendedPriceMargin: number
  profitMargin: number
  achievedMarginPct: number

  // Markup-based pricing (price = cost × (1 + markup%))
  targetMarkupPct: number
  recommendedPriceMarkup: number
  profitMarkup: number
  achievedMarkupPct: number
}

// ─── Helpers ──────────────────────────────────────────────────────

function round2(v: number): number {
  return Math.round(v * 100) / 100
}

const DEFAULT_MARGIN_PCT = 30
const DEFAULT_MARKUP_PCT = 40

// ─── Main calculation ─────────────────────────────────────────────

export function computeRecipeCost(
  recipe: RecipeForCalc,
  ingredients: IngredientLine[],
  settings: CostSettings
): RecipeCostBreakdown {
  // ── Ingredient lines ─────────────────────────────────────────
  const ingredientLines: IngredientCostLine[] = ingredients.map((ing) => ({
    ...ing,
    subtotal: round2(ing.quantity * ing.costPerUnit),
  }))

  const ingredientCost = round2(ingredientLines.reduce((sum, l) => sum + l.subtotal, 0))

  // ── Labor ────────────────────────────────────────────────────
  const laborCost = round2((recipe.estimatedLaborMinutes / 60) * settings.hourlyLaborRate)

  // ── Other costs ──────────────────────────────────────────────
  const decorationCost = round2(recipe.decorationCost ?? 0)
  const packagingCost = round2(recipe.packagingCost ?? 0)
  const utilitiesCost = round2(recipe.utilitiesCost ?? 0)
  const overheadCost = round2(recipe.overheadCost ?? 0)

  // ── Total ────────────────────────────────────────────────────
  const totalProductionCost = round2(
    ingredientCost + laborCost + decorationCost + packagingCost + utilitiesCost + overheadCost
  )

  // ── Margin-based pricing ──────────────────────────────────────
  const targetMarginPct = recipe.targetMarginPct ?? DEFAULT_MARGIN_PCT
  const safeMargin = Math.min(Math.max(targetMarginPct, 0), 99.99)
  const recommendedPriceMargin =
    safeMargin >= 100
      ? totalProductionCost * 10
      : round2(totalProductionCost / (1 - safeMargin / 100))
  const profitMargin = round2(recommendedPriceMargin - totalProductionCost)
  const achievedMarginPct =
    recommendedPriceMargin > 0 ? round2((profitMargin / recommendedPriceMargin) * 100) : 0

  // ── Markup-based pricing ──────────────────────────────────────
  const targetMarkupPct = recipe.targetMarkupPct ?? DEFAULT_MARKUP_PCT
  const recommendedPriceMarkup = round2(
    totalProductionCost * (1 + Math.max(targetMarkupPct, 0) / 100)
  )
  const profitMarkup = round2(recommendedPriceMarkup - totalProductionCost)
  const achievedMarkupPct =
    totalProductionCost > 0 ? round2((profitMarkup / totalProductionCost) * 100) : 0

  return {
    ingredientLines,
    ingredientCost,
    laborCost,
    decorationCost,
    packagingCost,
    utilitiesCost,
    overheadCost,
    totalProductionCost,
    targetMarginPct,
    recommendedPriceMargin,
    profitMargin,
    achievedMarginPct,
    targetMarkupPct,
    recommendedPriceMarkup,
    profitMarkup,
    achievedMarkupPct,
  }
}
