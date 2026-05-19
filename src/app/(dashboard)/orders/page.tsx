import type { Metadata } from "next"
import Link from "next/link"
import { Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { requireAuth } from "@/lib/auth/session"
import { getOrders } from "@/features/orders/queries/order.queries"
import { OrderTable } from "@/features/orders/components/OrderTable"

export const metadata: Metadata = { title: "Orders" }

export default async function OrdersPage() {
  const user = await requireAuth()
  const isAdmin = user.role === "ADMIN"

  const orders = await getOrders()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Orders</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {orders.length} order{orders.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Button asChild>
          <Link href="/orders/new">
            <Plus className="mr-2 h-4 w-4" />
            New order
          </Link>
        </Button>
      </div>

      <OrderTable orders={orders} isAdmin={isAdmin} />
    </div>
  )
}
