import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ChevronLeft } from "lucide-react"

import { requireAuth } from "@/lib/auth/session"
import { getOrder, getProductVariantOptions } from "@/features/orders/queries/order.queries"
import { getCustomersForSearch } from "@/features/customers/queries/customer.queries"
import { OrderForm } from "@/features/orders/components/OrderForm"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const order = await getOrder(id)
  return { title: order ? `Edit: ${order.orderNumber}` : "Edit Order" }
}

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function EditOrderPage({ params }: PageProps) {
  const { id } = await params
  await requireAuth()

  const [order, variantOptions, customers] = await Promise.all([
    getOrder(id),
    getProductVariantOptions(),
    getCustomersForSearch(),
  ])

  if (!order) notFound()

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href={`/orders/${id}`}
          className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          {order.orderNumber}
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">Edit order</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Changes to items will update the order totals. Original price snapshots are preserved
          unless you edit the unit price field directly.
        </p>
      </div>

      <OrderForm mode="edit" order={order} variantOptions={variantOptions} customers={customers} />
    </div>
  )
}
