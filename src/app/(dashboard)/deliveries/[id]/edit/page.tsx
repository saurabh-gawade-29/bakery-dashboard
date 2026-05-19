import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ChevronLeft } from "lucide-react"

import { requireAuth } from "@/lib/auth/session"
import {
  getDelivery,
  getDeliveryZones,
  getDeliverySettings,
  getCustomerAddresses,
} from "@/features/deliveries/queries/delivery.queries"
import { getStaffOptions } from "@/features/orders/queries/order.queries"
import { DeliveryForm } from "@/features/deliveries/components/DeliveryForm"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const delivery = await getDelivery(id)
  return { title: delivery ? `Edit Delivery — ${delivery.orderNumber}` : "Edit Delivery" }
}

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function EditDeliveryPage({ params }: PageProps) {
  const { id } = await params
  await requireAuth()

  const delivery = await getDelivery(id)
  if (!delivery) notFound()

  const [zones, staffOptions, settings, addressOptions] = await Promise.all([
    getDeliveryZones(),
    getStaffOptions(),
    getDeliverySettings(),
    getCustomerAddresses(delivery.customerId),
  ])

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href={`/deliveries/${id}`}
          className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          {delivery.orderNumber}
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">Edit delivery</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Update delivery details, pricing, or driver assignment.
        </p>
      </div>

      <DeliveryForm
        mode="edit"
        delivery={delivery}
        orders={[]}
        zones={zones}
        staffOptions={staffOptions}
        settings={settings}
        addressOptions={addressOptions}
      />
    </div>
  )
}
