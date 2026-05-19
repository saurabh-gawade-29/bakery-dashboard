/**
 * Standard return type for every server action in the app.
 *
 * Usage in a server action:
 *   export async function createOrder(input): Promise<ActionResult<Order>> { ... }
 *
 * Usage in a client component:
 *   const result = await createOrder(data)
 *   if (!result.success) toast.error(result.error)
 */
export type ActionResult<T = void> =
  | (T extends void ? { success: true; data?: void } : { success: true; data: T })
  | {
      success: false
      error: string
      /** Per-field validation errors — map of field name → array of messages */
      fieldErrors?: Record<string, string[]>
    }

/**
 * Standard pagination parameters shared across list queries.
 */
export type PaginationParams = {
  page?: number
  limit?: number
  search?: string
  sortBy?: string
  sortOrder?: "asc" | "desc"
}

/**
 * Standard paginated response wrapper.
 */
export type PaginatedResult<T> = {
  data: T[]
  total: number
  page: number
  limit: number
  totalPages: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}
