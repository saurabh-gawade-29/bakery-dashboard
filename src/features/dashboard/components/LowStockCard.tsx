import Link from "next/link"
import { AlertTriangle, ArrowRight, PackageSearch } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import type { LowStockRow } from "@/features/dashboard/queries/dashboard.queries"

// ── Stock level indicator ─────────────────────────────────────────

function StockBar({ current, threshold }: { current: number; threshold: number }) {
  // Show progress relative to 2× threshold so the bar has useful context
  const ceiling = Math.max(threshold * 2, 1)
  const pct = Math.min((current / ceiling) * 100, 100)

  const barClass =
    current === 0
      ? "[&>div]:bg-destructive"
      : current < threshold * 0.5
        ? "[&>div]:bg-destructive"
        : "[&>div]:bg-amber-500"

  return <Progress value={pct} className={`h-1.5 ${barClass}`} />
}

// ── Component ─────────────────────────────────────────────────────

interface LowStockCardProps {
  items: LowStockRow[]
}

export function LowStockCard({ items }: LowStockCardProps) {
  const criticalCount = items.filter((i) => i.currentStock === 0).length

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            <div>
              <CardTitle className="text-base font-semibold">Low Stock</CardTitle>
              <CardDescription>
                {items.length === 0
                  ? "All ingredients stocked"
                  : `${items.length} ingredient${items.length !== 1 ? "s" : ""} need restocking`}
              </CardDescription>
            </div>
          </div>
          <Button variant="ghost" size="sm" asChild className="text-xs">
            <Link href="/inventory">
              Inventory <ArrowRight className="ml-1 h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>

        {criticalCount > 0 && (
          <div className="mt-2 flex items-center gap-2 rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            {criticalCount} ingredient{criticalCount !== 1 ? "s are" : " is"} completely out of
            stock
          </div>
        )}
      </CardHeader>

      <CardContent className="p-0">
        {items.length === 0 ? (
          <div className="flex h-32 flex-col items-center justify-center gap-2 text-muted-foreground">
            <PackageSearch className="h-8 w-8 opacity-40" />
            <p className="text-sm">All ingredients are well stocked</p>
          </div>
        ) : (
          <ul className="divide-y">
            {items.map((item) => {
              const isEmpty = item.currentStock === 0
              const isCritical = item.currentStock < item.lowStockThreshold * 0.5

              return (
                <li key={item.id} className="flex items-center gap-3 px-6 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/inventory/${item.id}`}
                        className="truncate text-sm font-medium hover:underline"
                      >
                        {item.name}
                      </Link>
                      {item.category && (
                        <span className="hidden shrink-0 text-xs text-muted-foreground sm:inline">
                          {item.category}
                        </span>
                      )}
                    </div>
                    <div className="mt-1">
                      <StockBar current={item.currentStock} threshold={item.lowStockThreshold} />
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <Badge
                      variant={isEmpty ? "destructive" : "outline"}
                      className={
                        isEmpty
                          ? ""
                          : isCritical
                            ? "border-destructive/50 text-destructive"
                            : "border-amber-300 text-amber-700 dark:border-amber-700 dark:text-amber-400"
                      }
                    >
                      {isEmpty ? "Out of stock" : `${item.currentStock} ${item.unit.toLowerCase()}`}
                    </Badge>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      min {item.lowStockThreshold} {item.unit.toLowerCase()}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
