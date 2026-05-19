import type { Metadata } from "next"
import Link from "next/link"
import { Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/shared/PageHeader"
import { requireAdmin } from "@/lib/auth/session"
import { getExpenses } from "@/features/expenses/queries/expense.queries"
import { ExpenseTable } from "@/features/expenses/components/ExpenseTable"

export const metadata: Metadata = { title: "Expenses" }

export default async function ExpensesPage() {
  await requireAdmin()

  const { data: expenses } = await getExpenses({ limit: 500 })

  return (
    <div className="space-y-6">
      <PageHeader
        title="Expenses"
        description="Track business costs and overheads"
        action={
          <Button asChild>
            <Link href="/expenses/new">
              <Plus className="mr-2 h-4 w-4" />
              Record expense
            </Link>
          </Button>
        }
      />

      <ExpenseTable expenses={expenses} />
    </div>
  )
}
