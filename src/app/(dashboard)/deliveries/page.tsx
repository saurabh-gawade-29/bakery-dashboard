import type { Metadata } from "next"
import Link from "next/link"
import { Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { requireAuth } from "@/lib/auth/session"
import { getDeliveries } from "@/features/deliveries/queries/delivery.queries"
import { DeliveryTable } from "@/features/deliveries/components/DeliveryTable"

export const metadata: Metadata = { title: "Deliveries" }

export default async function DeliveriesPage() {
  const user = await requireAuth()
  const isAdmin = user.role === "ADMIN"

  const deliveries = await getDeliveries()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Deliveries</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {deliveries.length} active delivery record{deliveries.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Button asChild>
          <Link href="/deliveries/new">
            <Plus className="mr-2 h-4 w-4" />
            New delivery
          </Link>
        </Button>
      </div>

      <DeliveryTable deliveries={deliveries} isAdmin={isAdmin} />
    </div>
  )
}
