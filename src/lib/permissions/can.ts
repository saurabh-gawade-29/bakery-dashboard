import { PERMISSIONS, type Action, type Resource } from "./permissions"

export type { Action, Resource }
import type { Role } from "@prisma/client"

type UserLike = { role: Role }

/**
 * Check if a user is allowed to perform `action` on `resource`.
 *
 * @example
 * can(user, "read", "analytics")    // → false for STAFF
 * can(user, "create", "orders")     // → true for STAFF
 * can(user, "void", "invoices")     // → false for STAFF
 */
export function can(user: UserLike, action: Action, resource: Resource): boolean {
  const allowed = PERMISSIONS[user.role]?.[resource]
  return allowed?.includes(action) ?? false
}

/**
 * Like `can`, but throws ForbiddenError instead of returning false.
 * Use in server actions where you want to abort early on permission failure.
 */
export function assertCan(user: UserLike, action: Action, resource: Resource): void {
  if (!can(user, action, resource)) {
    throw new Error(`Forbidden: cannot ${action} ${resource}`)
  }
}

/**
 * True if the user holds the ADMIN role.
 */
export function isAdmin(user: UserLike): boolean {
  return user.role === "ADMIN"
}
