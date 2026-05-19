import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ChevronLeft, Pencil, RefreshCw, ExternalLink } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { PageHeader } from "@/components/shared/PageHeader"
import { requireAdmin } from "@/lib/auth/session"
import { getExpenseById } from "@/features/expenses/queries/expense.queries"
import { CATEGORY_LABELS } from "@/features/expenses/schemas/expense.schema"
import { formatCurrency } from "@/lib/utils/currency"
import { formatDate, formatDateTime } from "@/lib/utils/dates"

interface Props {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const expense = await getExpenseById(id)
  return { title: expense?.title ?? "Expense" }
}

export default async function ExpenseDetailPage({ params }: Props) {
  await requireAdmin()

  const { id } = await params
  const expense = await getExpenseById(id)
  if (!expense) notFound()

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
        <PageHeader
          title={expense.title}
          description={formatDate(expense.expenseDate)}
          action={
            <Button asChild variant="outline">
              <Link href={`/expenses/${expense.id}/edit`}>
                <Pencil className="mr-2 h-4 w-4" />
                Edit
              </Link>
            </Button>
          }
        />
      </div>

      <div className="divide-y rounded-xl border bg-card shadow-sm">
        {/* Amount + Category */}
        <div className="grid grid-cols-2 gap-6 p-6">
          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Amount
            </p>
            <p className="text-2xl font-bold tabular-nums">{formatCurrency(expense.amount)}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Category
            </p>
            <Badge variant="secondary" className="text-sm">
              {CATEGORY_LABELS[expense.category]}
            </Badge>
          </div>
        </div>

        <Separator />

        {/* Details */}
        <div className="space-y-4 p-6">
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Date
              </dt>
              <dd className="mt-1 text-sm">{formatDate(expense.expenseDate)}</dd>
            </div>

            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Recurring
              </dt>
              <dd className="mt-1 flex items-center gap-1.5 text-sm">
                {expense.isRecurring ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 text-muted-foreground" />
                    Yes
                  </>
                ) : (
                  "No"
                )}
              </dd>
            </div>

            {expense.supplier && (
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Supplier
                </dt>
                <dd className="mt-1 text-sm">{expense.supplier.name}</dd>
              </div>
            )}

            {expense.createdBy && (
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Recorded by
                </dt>
                <dd className="mt-1 text-sm">{expense.createdBy.name}</dd>
              </div>
            )}

            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Created
              </dt>
              <dd className="mt-1 text-sm text-muted-foreground">
                {formatDateTime(expense.createdAt)}
              </dd>
            </div>
          </dl>

          {expense.description && (
            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Notes
              </p>
              <p className="whitespace-pre-wrap text-sm">{expense.description}</p>
            </div>
          )}

          {expense.receiptUrl && (
            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Receipt
              </p>
              <a
                href={expense.receiptUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm text-primary underline underline-offset-2"
              >
                View receipt
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
