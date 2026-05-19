import type { Metadata } from "next"
import Link from "next/link"
import { ChevronLeft } from "lucide-react"

import { requireAuth } from "@/lib/auth/session"
import { CustomerForm } from "@/features/customers/components/CustomerForm"

export const metadata: Metadata = { title: "New Customer" }

export default async function NewCustomerPage() {
  await requireAuth()

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href="/customers"
          className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          Customers
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">New customer</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Add contact details, preferences, and delivery addresses.
        </p>
      </div>

      <CustomerForm mode="create" />
    </div>
  )
}
