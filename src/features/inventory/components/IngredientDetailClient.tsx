"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { PackageMinus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { StockAdjustDialog } from "./StockAdjustDialog"
import type { IngredientSummary } from "@/server/repositories/ingredient.repository"

interface IngredientDetailClientProps {
  ingredient: IngredientSummary
}

export function IngredientDetailClient({ ingredient }: IngredientDetailClientProps) {
  const router = useRouter()
  const [adjustOpen, setAdjustOpen] = useState(false)

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setAdjustOpen(true)}>
        <PackageMinus className="mr-2 h-4 w-4" />
        Adjust stock
      </Button>

      <StockAdjustDialog
        ingredient={ingredient}
        open={adjustOpen}
        onOpenChange={setAdjustOpen}
        onSuccess={() => router.refresh()}
      />
    </>
  )
}
