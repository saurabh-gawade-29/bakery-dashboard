import { TrendingUp, Tag } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { formatCurrency } from "@/lib/utils/currency"
import type { RecipeCostBreakdown } from "@/features/recipes/lib/recipe.calculations"

// ─── Line item row ─────────────────────────────────────────────────

function CostLine({
  label,
  amount,
  pct,
  bold,
  className,
}: {
  label: string
  amount: number
  pct?: number
  bold?: boolean
  className?: string
}) {
  return (
    <div
      className={`flex items-center justify-between gap-2 text-sm ${bold ? "font-semibold" : ""} ${className ?? ""}`}
    >
      <span className={bold ? "text-foreground" : "text-muted-foreground"}>{label}</span>
      <span className="flex items-center gap-2">
        {pct !== undefined && (
          <span className="text-xs text-muted-foreground">{pct.toFixed(1)}%</span>
        )}
        {formatCurrency(amount)}
      </span>
    </div>
  )
}

// ─── Pricing row ───────────────────────────────────────────────────

function PricingRow({
  label,
  target,
  price,
  profit,
  pct,
  icon: Icon,
}: {
  label: string
  target: string
  price: number
  profit: number
  pct: number
  icon: typeof TrendingUp
}) {
  const isProfitable = profit > 0

  return (
    <div className="rounded-lg border bg-muted/30 p-3">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-muted-foreground" />
          <div>
            <p className="text-xs font-medium text-muted-foreground">{label}</p>
            <p className="text-xs text-muted-foreground">Target: {target}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-lg font-bold">{formatCurrency(price)}</p>
          <p
            className={`text-xs font-medium ${isProfitable ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"}`}
          >
            {isProfitable ? "+" : ""}
            {formatCurrency(profit)} profit ({pct.toFixed(1)}%)
          </p>
        </div>
      </div>
    </div>
  )
}

// ─── Main component ────────────────────────────────────────────────

interface CostBreakdownCardProps {
  breakdown: RecipeCostBreakdown
}

export function CostBreakdownCard({ breakdown }: CostBreakdownCardProps) {
  const {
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
  } = breakdown

  // Percentage of total for each line
  const pct = (v: number) => (totalProductionCost > 0 ? (v / totalProductionCost) * 100 : 0)

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">Cost Breakdown</CardTitle>
        <CardDescription>
          Production costs calculated from current ingredient prices
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Cost components */}
        <div className="space-y-2">
          <CostLine label="Ingredient cost" amount={ingredientCost} pct={pct(ingredientCost)} />
          {laborCost > 0 && (
            <CostLine label="Labour cost" amount={laborCost} pct={pct(laborCost)} />
          )}
          {decorationCost > 0 && (
            <CostLine label="Decoration" amount={decorationCost} pct={pct(decorationCost)} />
          )}
          {packagingCost > 0 && (
            <CostLine label="Packaging" amount={packagingCost} pct={pct(packagingCost)} />
          )}
          {utilitiesCost > 0 && (
            <CostLine label="Utilities" amount={utilitiesCost} pct={pct(utilitiesCost)} />
          )}
          {overheadCost > 0 && (
            <CostLine label="Overhead" amount={overheadCost} pct={pct(overheadCost)} />
          )}
        </div>

        <Separator />

        <CostLine label="Total production cost" amount={totalProductionCost} bold />

        <Separator />

        {/* Pricing recommendations */}
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Recommended selling price
          </p>

          <PricingRow
            label="Margin-based price"
            target={`${targetMarginPct}% margin`}
            price={recommendedPriceMargin}
            profit={profitMargin}
            pct={achievedMarginPct}
            icon={TrendingUp}
          />

          <PricingRow
            label="Markup-based price"
            target={`${targetMarkupPct}% markup`}
            price={recommendedPriceMarkup}
            profit={profitMarkup}
            pct={achievedMarkupPct}
            icon={Tag}
          />
        </div>

        {totalProductionCost === 0 && (
          <Badge variant="outline" className="w-full justify-center text-muted-foreground">
            Add ingredients and costs to see the breakdown
          </Badge>
        )}
      </CardContent>
    </Card>
  )
}
