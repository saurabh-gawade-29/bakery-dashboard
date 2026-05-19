import type { Metadata } from "next"
import Link from "next/link"
import { Plus, AlertTriangle } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { PageHeader } from "@/components/shared/PageHeader"
import { requireAuth } from "@/lib/auth/session"
import { can } from "@/lib/permissions/can"
import {
  getIngredients,
  getIngredientCategories,
  getLowStockIngredients,
} from "@/features/inventory/queries/inventory.queries"
import { InventoryPageClient } from "@/features/inventory/components/InventoryPageClient"

export const metadata: Metadata = { title: "Inventory" }

export default async function InventoryPage() {
  const user = await requireAuth()
  const isAdmin = user.role === "ADMIN"
  const showCostData = can(user, "read", "pricing")

  const [{ data: ingredients }, categories, lowStockItems] = await Promise.all([
    getIngredients({ limit: 500 }),
    getIngredientCategories(),
    getLowStockIngredients(),
  ])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory"
        description="Track ingredients and stock levels"
        action={
          isAdmin ? (
            <Button asChild>
              <Link href="/inventory/new">
                <Plus className="mr-2 h-4 w-4" />
                Add ingredient
              </Link>
            </Button>
          ) : undefined
        }
      />

      {lowStockItems.length > 0 && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <span className="font-medium">
              {lowStockItems.length} ingredient{lowStockItems.length !== 1 ? "s" : ""} below
              low-stock threshold:
            </span>{" "}
            {lowStockItems
              .slice(0, 5)
              .map((i) => i.name)
              .join(", ")}
            {lowStockItems.length > 5 && ` and ${lowStockItems.length - 5} more`}.
          </AlertDescription>
        </Alert>
      )}

      <InventoryPageClient
        ingredients={ingredients}
        categories={categories}
        userRole={user.role}
        showCostData={showCostData}
      />
    </div>
  )
}
