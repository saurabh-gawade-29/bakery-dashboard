import type { Metadata } from "next"
import Link from "next/link"
import { ChevronLeft } from "lucide-react"

import { requireAuth } from "@/lib/auth/session"
import { getProductVariantOptions } from "@/features/orders/queries/order.queries"
import { getCustomersForSearch } from "@/features/customers/queries/customer.queries"
import { OrderForm } from "@/features/orders/components/OrderForm"
import { db } from "@/server/db"

export const metadata: Metadata = { title: "New Order" }

export default async function NewOrderPage() {
  await requireAuth()

  const [variantOptions, customers, settings] = await Promise.all([
    getProductVariantOptions(),
    getCustomersForSearch(),
    db.businessSettings.findUnique({
      where: { id: "singleton" },
      select: { defaultTaxRate: true },
    }),
  ])

  const defaultTaxRate = settings?.defaultTaxRate ? Number(settings.defaultTaxRate) : 0

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href="/orders"
          className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          Orders
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">New order</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Add a customer, attach products, and set pricing. Prices are snapshotted at creation.
        </p>
      </div>

      <OrderForm
        mode="create"
        variantOptions={variantOptions}
        customers={customers}
        defaultTaxRate={defaultTaxRate}
      />
    </div>
  )
}
