import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ChevronLeft } from "lucide-react"

import { requireAuth } from "@/lib/auth/session"
import { getCustomer } from "@/features/customers/queries/customer.queries"
import { CustomerForm } from "@/features/customers/components/CustomerForm"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const customer = await getCustomer(id)
  return { title: customer ? `Edit: ${customer.name}` : "Edit Customer" }
}

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function EditCustomerPage({ params }: PageProps) {
  const { id } = await params
  await requireAuth()

  const customer = await getCustomer(id)
  if (!customer) notFound()

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href={`/customers/${id}`}
          className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          {customer.name}
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">Edit customer</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Update contact details, preferences, and addresses. Removed addresses are only deleted if
          they have not been used in any deliveries.
        </p>
      </div>

      <CustomerForm mode="edit" customer={customer} />
    </div>
  )
}
