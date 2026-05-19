/**
 * ingredient.repository.ts — All database access for Ingredient and related entities
 *
 * Called by:
 *  - features/inventory/queries/inventory.queries.ts
 *  - features/inventory/actions/inventory.actions.ts
 *
 * Never import this from client components or pages.
 * All Decimal/Date values are serialized to number/string here.
 */

import { db } from "@/server/db"
import type { MeasurementUnit, IngredientTxType, Prisma } from "@prisma/client"
import {
  ADDITIVE_TX_TYPES,
  SUBTRACTIVE_TX_TYPES,
  type ManualTxType,
} from "@/features/inventory/schemas/inventory.schema"

// ─── Serialized output types (safe to pass to client components) ──

export type IngredientSummary = {
  id: string
  name: string
  category: string | null
  unit: MeasurementUnit
  costPerUnit: number
  currentStock: number
  lowStockThreshold: number
  isActive: boolean
  isLowStock: boolean
  sku: string | null
  supplier: { id: string; name: string } | null
  createdAt: string
  updatedAt: string
}

export type IngredientDetail = IngredientSummary & {
  description: string | null
  supplierId: string | null
}

export type IngredientTransactionRow = {
  id: string
  type: IngredientTxType
  quantity: number
  costPerUnit: number | null
  stockBefore: number
  stockAfter: number
  reference: string | null
  note: string | null
  orderId: string | null
  performedBy: { id: string; name: string } | null
  createdAt: string
}

// ─── Shared Prisma select objects ────────────────────────────────

const INGREDIENT_SUMMARY_SELECT = {
  id: true,
  name: true,
  category: true,
  unit: true,
  costPerUnit: true,
  currentStock: true,
  lowStockThreshold: true,
  isActive: true,
  sku: true,
  createdAt: true,
  updatedAt: true,
  supplier: { select: { id: true, name: true } },
} satisfies Prisma.IngredientSelect

const INGREDIENT_DETAIL_SELECT = {
  ...INGREDIENT_SUMMARY_SELECT,
  description: true,
  supplierId: true,
} satisfies Prisma.IngredientSelect

// ─── Serialization helpers ────────────────────────────────────────

function serializeSummary(
  r: Prisma.IngredientGetPayload<{ select: typeof INGREDIENT_SUMMARY_SELECT }>
): IngredientSummary {
  const stock = Number(r.currentStock)
  const threshold = Number(r.lowStockThreshold)
  return {
    id: r.id,
    name: r.name,
    category: r.category,
    unit: r.unit,
    costPerUnit: Number(r.costPerUnit),
    currentStock: stock,
    lowStockThreshold: threshold,
    isActive: r.isActive,
    isLowStock: threshold > 0 && stock <= threshold,
    sku: r.sku,
    supplier: r.supplier ?? null,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  }
}

function serializeDetail(
  r: Prisma.IngredientGetPayload<{ select: typeof INGREDIENT_DETAIL_SELECT }>
): IngredientDetail {
  return {
    ...serializeSummary(r),
    description: r.description,
    supplierId: r.supplierId,
  }
}

// ─────────────────────────────────────────────────────────────────
// Repository
// ─────────────────────────────────────────────────────────────────

export const ingredientRepository = {
  // ── List ───────────────────────────────────────────────────────

  /**
   * Paginated ingredient list with optional search + category filter.
   */
  async findMany(
    params: {
      search?: string
      category?: string
      isActive?: boolean
      page?: number
      limit?: number
    } = {}
  ): Promise<{ data: IngredientSummary[]; total: number }> {
    const { search, category, isActive = true, page = 1, limit = 100 } = params

    const where: Prisma.IngredientWhereInput = {
      isActive,
      ...(search && {
        OR: [
          { name: { contains: search } },
          { sku: { contains: search } },
          { category: { contains: search } },
        ],
      }),
      ...(category && { category }),
    }

    const [rows, total] = await db.$transaction([
      db.ingredient.findMany({
        where,
        select: INGREDIENT_SUMMARY_SELECT,
        orderBy: [{ category: "asc" }, { name: "asc" }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.ingredient.count({ where }),
    ])

    return { data: rows.map(serializeSummary), total }
  },

  /**
   * All active ingredients where currentStock ≤ lowStockThreshold > 0.
   * Filtered in application code (Prisma can't compare two fields).
   */
  async findLowStock(): Promise<IngredientSummary[]> {
    const rows = await db.ingredient.findMany({
      where: { isActive: true, lowStockThreshold: { gt: 0 } },
      select: INGREDIENT_SUMMARY_SELECT,
      orderBy: { name: "asc" },
    })
    return rows.map(serializeSummary).filter((r) => r.currentStock <= r.lowStockThreshold)
  },

  /**
   * Unique category values (for filter dropdown).
   */
  async getCategories(): Promise<string[]> {
    const rows = await db.ingredient.findMany({
      where: { isActive: true, category: { not: null } },
      select: { category: true },
      distinct: ["category"],
      orderBy: { category: "asc" },
    })
    return rows.map((r) => r.category!).filter(Boolean)
  },

  // ── Single record ──────────────────────────────────────────────

  async findById(id: string): Promise<IngredientDetail | null> {
    const r = await db.ingredient.findUnique({
      where: { id },
      select: INGREDIENT_DETAIL_SELECT,
    })
    return r ? serializeDetail(r) : null
  },

  // ── Create ─────────────────────────────────────────────────────

  /**
   * Create a new ingredient. If currentStock > 0, an OPENING_STOCK
   * transaction is automatically recorded.
   */
  async create(
    data: {
      name: string
      description?: string | null
      category?: string | null
      unit: MeasurementUnit
      costPerUnit: number
      currentStock: number
      lowStockThreshold: number
      supplierId?: string | null
      sku?: string | null
    },
    performedById?: string
  ): Promise<IngredientDetail> {
    const result = await db.$transaction(async (tx) => {
      const ingredient = await tx.ingredient.create({
        data: {
          name: data.name,
          description: data.description || null,
          category: data.category || null,
          unit: data.unit,
          costPerUnit: data.costPerUnit,
          currentStock: data.currentStock,
          lowStockThreshold: data.lowStockThreshold,
          supplierId: data.supplierId || null,
          sku: data.sku || null,
        },
        select: INGREDIENT_DETAIL_SELECT,
      })

      if (data.currentStock > 0) {
        await tx.ingredientTransaction.create({
          data: {
            ingredientId: ingredient.id,
            type: "OPENING_STOCK",
            quantity: data.currentStock,
            costPerUnit: data.costPerUnit,
            stockBefore: 0,
            stockAfter: data.currentStock,
            performedById: performedById ?? null,
            note: "Initial stock set on ingredient creation",
          },
        })
      }

      return ingredient
    })

    return serializeDetail(result)
  },

  // ── Update ─────────────────────────────────────────────────────

  /**
   * Update ingredient fields. If costPerUnit changes, a price history
   * record is automatically created.
   */
  async update(
    id: string,
    data: Partial<{
      name: string
      description: string | null
      category: string | null
      unit: MeasurementUnit
      costPerUnit: number
      lowStockThreshold: number
      supplierId: string | null
      sku: string | null
    }>
  ): Promise<IngredientDetail> {
    const result = await db.$transaction(async (tx) => {
      if (data.costPerUnit !== undefined) {
        const current = await tx.ingredient.findUnique({
          where: { id },
          select: { costPerUnit: true },
        })
        if (current && Number(current.costPerUnit) !== data.costPerUnit) {
          await tx.ingredientPriceHistory.create({
            data: {
              ingredientId: id,
              oldCostPerUnit: current.costPerUnit,
              newCostPerUnit: data.costPerUnit,
            },
          })
        }
      }

      return tx.ingredient.update({
        where: { id },
        data: {
          name: data.name,
          description: data.description,
          category: data.category,
          unit: data.unit,
          costPerUnit: data.costPerUnit,
          lowStockThreshold: data.lowStockThreshold,
          supplierId: data.supplierId,
          sku: data.sku,
        },
        select: INGREDIENT_DETAIL_SELECT,
      })
    })

    return serializeDetail(result)
  },

  /** Soft-delete (sets isActive = false). */
  async softDelete(id: string): Promise<void> {
    await db.ingredient.update({ where: { id }, data: { isActive: false } })
  },

  /** Re-activate a previously archived ingredient. */
  async restore(id: string): Promise<void> {
    await db.ingredient.update({ where: { id }, data: { isActive: true } })
  },

  // ── Stock adjustment ───────────────────────────────────────────

  /**
   * Atomically adjust stock and log the transaction.
   *
   * - RESTOCK / OPENING_STOCK / RETURN → increase stock
   * - WASTAGE / WRITE_OFF → decrease stock
   * - MANUAL_ADJUSTMENT → depends on `direction` ("add" | "remove")
   *
   * Stock never goes below 0.
   */
  async adjustStock(
    ingredientId: string,
    opts: {
      type: ManualTxType
      quantity: number
      direction?: "add" | "remove"
      note?: string | null
      reference?: string | null
      costPerUnit?: number | null
      performedById?: string | null
    }
  ): Promise<{ stockBefore: number; stockAfter: number }> {
    const { type, quantity, direction, note, reference, costPerUnit, performedById } = opts

    return db.$transaction(async (tx) => {
      const ingredient = await tx.ingredient.findUniqueOrThrow({
        where: { id: ingredientId },
        select: { currentStock: true, costPerUnit: true },
      })

      const stockBefore = Number(ingredient.currentStock)

      let delta: number
      if (ADDITIVE_TX_TYPES.has(type)) {
        delta = +quantity
      } else if (SUBTRACTIVE_TX_TYPES.has(type)) {
        delta = -quantity
      } else {
        // MANUAL_ADJUSTMENT
        delta = direction === "remove" ? -quantity : +quantity
      }

      const stockAfter = Math.max(0, stockBefore + delta)

      await tx.ingredient.update({
        where: { id: ingredientId },
        data: {
          currentStock: stockAfter,
          ...(costPerUnit != null && { costPerUnit }),
        },
      })

      // Record price change if cost was updated
      if (costPerUnit != null && Number(ingredient.costPerUnit) !== costPerUnit) {
        await tx.ingredientPriceHistory.create({
          data: {
            ingredientId,
            oldCostPerUnit: ingredient.costPerUnit,
            newCostPerUnit: costPerUnit,
          },
        })
      }

      await tx.ingredientTransaction.create({
        data: {
          ingredientId,
          type,
          quantity,
          costPerUnit: costPerUnit ?? null,
          stockBefore,
          stockAfter,
          note: note || null,
          reference: reference || null,
          performedById: performedById ?? null,
        },
      })

      return { stockBefore, stockAfter }
    })
  },

  // ── Transaction history ────────────────────────────────────────

  async findTransactions(
    ingredientId: string,
    { page = 1, limit = 25 }: { page?: number; limit?: number } = {}
  ): Promise<{ data: IngredientTransactionRow[]; total: number }> {
    const where = { ingredientId }

    const [rows, total] = await db.$transaction([
      db.ingredientTransaction.findMany({
        where,
        select: {
          id: true,
          type: true,
          quantity: true,
          costPerUnit: true,
          stockBefore: true,
          stockAfter: true,
          reference: true,
          note: true,
          orderId: true,
          createdAt: true,
          performedBy: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.ingredientTransaction.count({ where }),
    ])

    const data: IngredientTransactionRow[] = rows.map((r) => ({
      id: r.id,
      type: r.type,
      quantity: Number(r.quantity),
      costPerUnit: r.costPerUnit ? Number(r.costPerUnit) : null,
      stockBefore: Number(r.stockBefore),
      stockAfter: Number(r.stockAfter),
      reference: r.reference,
      note: r.note,
      orderId: r.orderId,
      performedBy: r.performedBy ?? null,
      createdAt: r.createdAt.toISOString(),
    }))

    return { data, total }
  },

  // ── Utility checks ─────────────────────────────────────────────

  /** Returns true if the name is already taken by a different ingredient. */
  async isNameTaken(name: string, excludeId?: string): Promise<boolean> {
    const existing = await db.ingredient.findUnique({
      where: { name },
      select: { id: true },
    })
    if (!existing) return false
    if (excludeId && existing.id === excludeId) return false
    return true
  },

  /** Returns true if the ingredient is referenced by at least one recipe. */
  async isUsedInRecipes(id: string): Promise<boolean> {
    const count = await db.recipeIngredient.count({ where: { ingredientId: id } })
    return count > 0
  },
}
