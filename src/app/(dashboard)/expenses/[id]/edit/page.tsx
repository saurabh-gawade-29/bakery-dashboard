import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ChevronLeft } from "lucide-react"

import { PageHeader } from "@/components/shared/PageHeader"
import { requireAdmin } from "@/lib/auth/session"
import { getExpenseById } from "@/features/expenses/queries/expense.queries"
import { getActiveSuppliers } from "@/features/inventory/queries/inventory.queries"
import { ExpenseForm } from "@/features/expenses/components/ExpenseForm"

interface Props {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const expense = await getExpenseById(id)
  return { title: expense ? `Edit — ${expense.title}` : "Edit Expense" }
}

export default async function EditExpensePage({ params }: Props) {
  await requireAdmin()

  const { id } = await params
  const [expense, suppliers] = await Promise.all([getExpenseById(id), getActiveSuppliers()])

  if (!expense) notFound()

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          href={`/expenses/${expense.id}`}
          className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          Back to expense
        </Link>
        <PageHeader title="Edit expense" description={expense.title} />
      </div>

      <div className="rounded-xl border bg-card p-6 shadow-sm">
        <ExpenseForm expense={expense} suppliers={suppliers} />
      </div>
    </div>
  )
}
