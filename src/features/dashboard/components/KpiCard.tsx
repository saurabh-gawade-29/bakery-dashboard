import { TrendingUp, TrendingDown, Minus } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import type { LucideIcon } from "lucide-react"

export interface KpiCardProps {
  title: string
  value: string
  subtitle?: string
  icon: LucideIcon
  /** Percentage change vs comparison period. null = no prior data. */
  trend?: {
    value: number
    label?: string
  } | null
  /** Accent variant — affects icon background and trend colour override */
  variant?: "default" | "success" | "warning" | "danger"
  className?: string
}

const VARIANT_ICON_BG: Record<NonNullable<KpiCardProps["variant"]>, string> = {
  default: "bg-primary/10 text-primary",
  success: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  warning: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  danger: "bg-destructive/10 text-destructive",
}

export function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  variant = "default",
  className,
}: KpiCardProps) {
  const iconBg = VARIANT_ICON_BG[variant]

  const trendIsPositive = trend && trend.value > 0
  const trendIsNegative = trend && trend.value < 0
  const trendIsNeutral = trend && trend.value === 0

  return (
    <Card className={cn("relative overflow-hidden", className)}>
      <CardContent className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold tracking-tight">{value}</p>

            {trend !== undefined && trend !== null ? (
              <div className="flex items-center gap-1">
                {trendIsPositive && (
                  <TrendingUp className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                )}
                {trendIsNegative && (
                  <TrendingDown className="h-3.5 w-3.5 shrink-0 text-destructive" />
                )}
                {trendIsNeutral && <Minus className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />}
                <span
                  className={cn(
                    "text-xs font-medium",
                    trendIsPositive && "text-emerald-600 dark:text-emerald-400",
                    trendIsNegative && "text-destructive",
                    trendIsNeutral && "text-muted-foreground"
                  )}
                >
                  {trend.value > 0 ? "+" : ""}
                  {trend.value}%{" "}
                  <span className="font-normal text-muted-foreground">
                    {trend.label ?? "vs last month"}
                  </span>
                </span>
              </div>
            ) : trend === null ? (
              <p className="text-xs text-muted-foreground">No prior data</p>
            ) : subtitle ? (
              <p className="text-xs text-muted-foreground">{subtitle}</p>
            ) : null}

            {trend !== undefined && subtitle && (
              <p className="text-xs text-muted-foreground">{subtitle}</p>
            )}
          </div>

          <div
            className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl", iconBg)}
          >
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
