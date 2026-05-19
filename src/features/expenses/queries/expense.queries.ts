import { expenseRepository } from "@/server/repositories/expense.repository"
import type { ExpenseCategory } from "@prisma/client"

export async function getExpenses(
  params: {
    search?: string
    category?: ExpenseCategory
    from?: Date
    to?: Date
    page?: number
    limit?: number
  } = {}
) {
  return expenseRepository.findMany(params)
}

export async function getExpenseById(id: string) {
  return expenseRepository.findById(id)
}

export async function getExpenseTotals(from?: Date, to?: Date) {
  return expenseRepository.getTotalByCategory(from, to)
}
