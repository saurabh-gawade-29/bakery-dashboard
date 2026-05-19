import type { Metadata } from "next"
import Link from "next/link"
import { Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { requireAuth } from "@/lib/auth/session"
import { can } from "@/lib/permissions/can"
import { getInvoices } from "@/features/invoices/queries/invoice.queries"
import { InvoiceTable } from "@/features/invoices/components/InvoiceTable"

export const metadata: Metadata = { title: "Invoices" }

export default async function InvoicesPage() {
  const user = await requireAuth()
  const isAdmin = user.role === "ADMIN"
  const canCreate = can(user, "create", "invoices")

  const invoices = await getInvoices()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Invoices</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {invoices.length} invoice{invoices.length !== 1 ? "s" : ""}
          </p>
        </div>
        {canCreate && (
          <Button asChild>
            <Link href="/invoices/new">
              <Plus className="mr-2 h-4 w-4" />
              New invoice
            </Link>
          </Button>
        )}
      </div>

      <InvoiceTable invoices={invoices} isAdmin={isAdmin} />
    </div>
  )
}
