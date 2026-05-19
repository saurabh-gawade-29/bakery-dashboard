"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { IngredientTable } from "./IngredientTable"
import { StockAdjustDialog } from "./StockAdjustDialog"
import type { IngredientSummary } from "@/server/repositories/ingredient.repository"
import type { Role } from "@prisma/client"

interface InventoryPageClientProps {
  ingredients: IngredientSummary[]
  categories: string[]
  userRole: Role
  showCostData: boolean
}

export function InventoryPageClient({
  ingredients,
  categories,
  userRole,
  showCostData,
}: InventoryPageClientProps) {
  const router = useRouter()
  const [adjustTarget, setAdjustTarget] = useState<IngredientSummary | null>(null)

  return (
    <>
      <IngredientTable
        ingredients={ingredients}
        categories={categories}
        userRole={userRole}
        showCostData={showCostData}
        onAdjustStock={(ingredient) => setAdjustTarget(ingredient)}
      />

      <StockAdjustDialog
        ingredient={adjustTarget}
        open={!!adjustTarget}
        onOpenChange={(open) => !open && setAdjustTarget(null)}
        onSuccess={() => router.refresh()}
      />
    </>
  )
}
