import type { Metadata } from "next"
import Link from "next/link"
import { ChevronLeft } from "lucide-react"

import { requireAuth } from "@/lib/auth/session"
import {
  getOrdersWithoutDelivery,
  getDeliveryZones,
  getDeliverySettings,
} from "@/features/deliveries/queries/delivery.queries"
import { getStaffOptions } from "@/features/orders/queries/order.queries"
import { DeliveryForm } from "@/features/deliveries/components/DeliveryForm"

export const metadata: Metadata = { title: "New Delivery" }

export default async function NewDeliveryPage() {
  await requireAuth()

  const [orders, zones, staffOptions, settings] = await Promise.all([
    getOrdersWithoutDelivery(),
    getDeliveryZones(),
    getStaffOptions(),
    getDeliverySettings(),
  ])

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href="/deliveries"
          className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          Deliveries
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">New delivery</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Set up delivery details, pricing, and driver assignment for an existing order.
        </p>
      </div>

      <DeliveryForm
        mode="create"
        orders={orders}
        zones={zones}
        staffOptions={staffOptions}
        settings={settings}
      />
    </div>
  )
}
