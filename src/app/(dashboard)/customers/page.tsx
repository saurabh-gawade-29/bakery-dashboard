import type { Metadata } from "next"
import Link from "next/link"
import { Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/shared/PageHeader"
import { requireAuth } from "@/lib/auth/session"
import { getCustomers } from "@/features/customers/queries/customer.queries"
import { CustomerTable } from "@/features/customers/components/CustomerTable"

export const metadata: Metadata = { title: "Customers" }

export default async function CustomersPage() {
  const user = await requireAuth()
  const isAdmin = user.role === "ADMIN"

  // Include inactive so the table can offer "show inactive" toggle
  const customers = await getCustomers({ includeInactive: true })

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customers"
        description="Manage your customer database, contact details, and order history."
        action={
          <Button asChild>
            <Link href="/customers/new">
              <Plus className="mr-2 h-4 w-4" />
              New customer
            </Link>
          </Button>
        }
      />

      <CustomerTable customers={customers} isAdmin={isAdmin} />
    </div>
  )
}
