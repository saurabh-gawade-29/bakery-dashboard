import { db } from "@/server/db"
import type { ExpenseCategory, Prisma } from "@prisma/client"

// ─── Serialized output types ──────────────────────────────────────

export type ExpenseSummary = {
  id: string
  title: string
  category: ExpenseCategory
  amount: number
  expenseDate: string
  isRecurring: boolean
  supplier: { id: string; name: string } | null
  createdBy: { id: string; name: string } | null
  createdAt: string
}

export type ExpenseDetail = ExpenseSummary & {
  description: string | null
  receiptUrl: string | null
  supplierId: string | null
}

// ─── Shared select objects ────────────────────────────────────────

const EXPENSE_SUMMARY_SELECT = {
  id: true,
  title: true,
  category: true,
  amount: true,
  expenseDate: true,
  isRecurring: true,
  createdAt: true,
  supplier: { select: { id: true, name: true } },
  createdBy: { select: { id: true, name: true } },
} satisfies Prisma.ExpenseSelect

const EXPENSE_DETAIL_SELECT = {
  ...EXPENSE_SUMMARY_SELECT,
  description: true,
  receiptUrl: true,
  supplierId: true,
} satisfies Prisma.ExpenseSelect

// ─── Serialization ────────────────────────────────────────────────

function serializeSummary(
  r: Prisma.ExpenseGetPayload<{ select: typeof EXPENSE_SUMMARY_SELECT }>
): ExpenseSummary {
  return {
    id: r.id,
    title: r.title,
    category: r.category,
    amount: Number(r.amount),
    expenseDate: r.expenseDate.toISOString(),
    isRecurring: r.isRecurring,
    supplier: r.supplier ?? null,
    createdBy: r.createdBy ?? null,
    createdAt: r.createdAt.toISOString(),
  }
}

function serializeDetail(
  r: Prisma.ExpenseGetPayload<{ select: typeof EXPENSE_DETAIL_SELECT }>
): ExpenseDetail {
  return {
    ...serializeSummary(r),
    description: r.description,
    receiptUrl: r.receiptUrl,
    supplierId: r.supplierId,
  }
}

// ─────────────────────────────────────────────────────────────────
// Repository
// ─────────────────────────────────────────────────────────────────

export const expenseRepository = {
  async findMany(
    params: {
      search?: string
      category?: ExpenseCategory
      from?: Date
      to?: Date
      page?: number
      limit?: number
    } = {}
  ): Promise<{ data: ExpenseSummary[]; total: number }> {
    const { search, category, from, to, page = 1, limit = 100 } = params

    const where: Prisma.ExpenseWhereInput = {
      ...(search && {
        OR: [{ title: { contains: search } }, { description: { contains: search } }],
      }),
      ...(category && { category }),
      ...(from || to
        ? {
            expenseDate: {
              ...(from && { gte: from }),
              ...(to && { lte: to }),
            },
          }
        : {}),
    }

    const [rows, total] = await db.$transaction([
      db.expense.findMany({
        where,
        select: EXPENSE_SUMMARY_SELECT,
        orderBy: { expenseDate: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.expense.count({ where }),
    ])

    return { data: rows.map(serializeSummary), total }
  },

  async findById(id: string): Promise<ExpenseDetail | null> {
    const r = await db.expense.findUnique({
      where: { id },
      select: EXPENSE_DETAIL_SELECT,
    })
    return r ? serializeDetail(r) : null
  },

  async create(
    data: {
      title: string
      description?: string | null
      category: ExpenseCategory
      amount: number
      expenseDate: Date
      supplierId?: string | null
      receiptUrl?: string | null
      isRecurring?: boolean
    },
    createdById?: string
  ): Promise<ExpenseDetail> {
    const r = await db.expense.create({
      data: {
        title: data.title,
        description: data.description || null,
        category: data.category,
        amount: data.amount,
        expenseDate: data.expenseDate,
        supplierId: data.supplierId || null,
        receiptUrl: data.receiptUrl || null,
        isRecurring: data.isRecurring ?? false,
        createdById: createdById ?? null,
      },
      select: EXPENSE_DETAIL_SELECT,
    })
    return serializeDetail(r)
  },

  async update(
    id: string,
    data: Partial<{
      title: string
      description: string | null
      category: ExpenseCategory
      amount: number
      expenseDate: Date
      supplierId: string | null
      receiptUrl: string | null
      isRecurring: boolean
    }>
  ): Promise<ExpenseDetail> {
    const r = await db.expense.update({
      where: { id },
      data,
      select: EXPENSE_DETAIL_SELECT,
    })
    return serializeDetail(r)
  },

  async delete(id: string): Promise<void> {
    await db.expense.delete({ where: { id } })
  },

  async getTotalByCategory(
    from?: Date,
    to?: Date
  ): Promise<{ category: ExpenseCategory; total: number }[]> {
    const where: Prisma.ExpenseWhereInput = {
      ...(from || to
        ? { expenseDate: { ...(from && { gte: from }), ...(to && { lte: to }) } }
        : {}),
    }

    const rows = await db.expense.groupBy({
      by: ["category"],
      where,
      _sum: { amount: true },
      orderBy: { _sum: { amount: "desc" } },
    })

    return rows.map((r) => ({
      category: r.category,
      total: Number(r._sum.amount ?? 0),
    }))
  },
}
