import type { Metadata } from "next"
import Link from "next/link"
import { ChevronLeft } from "lucide-react"

import { PageHeader } from "@/components/shared/PageHeader"
import { requireAdmin } from "@/lib/auth/session"
import { getActiveSuppliers } from "@/features/inventory/queries/inventory.queries"
import { ExpenseForm } from "@/features/expenses/components/ExpenseForm"

export const metadata: Metadata = { title: "Record Expense" }

export default async function NewExpensePage() {
  await requireAdmin()

  const suppliers = await getActiveSuppliers()

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          href="/expenses"
          className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          Back to expenses
        </Link>
        <PageHeader title="Record expense" description="Log a new business expense" />
      </div>

      <div className="rounded-xl border bg-card p-6 shadow-sm">
        <ExpenseForm suppliers={suppliers} />
      </div>
    </div>
  )
}
