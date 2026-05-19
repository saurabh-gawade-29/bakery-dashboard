/**
 * session.ts — Server-side session helpers
 *
 * These are the primary entry points for reading auth state in:
 *  - Server Components (page.tsx, layout.tsx)
 *  - Server Actions (features/[feature]/actions/[name].actions.ts)
 *  - Route Handlers (app/api/*)
 *
 * Never import `auth` from "@/auth" directly in page/feature code.
 * Always go through these helpers — they provide the right guard semantics.
 */

import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { can, type Action, type Resource } from "@/lib/permissions/can"
import { ForbiddenError, UnauthorizedError } from "@/lib/utils/errors"
import type { Role } from "@prisma/client"

// ─── Type alias matching what NextAuth puts on session.user ─────
export type AuthUser = {
  id: string
  name?: string | null
  email?: string | null
  image?: string | null
  role: Role
}

// ─────────────────────────────────────────────────────────────────
// READ — non-throwing helpers
// ─────────────────────────────────────────────────────────────────

/**
 * Returns the current session object, or null if not authenticated.
 * Safe to call from any server context.
 */
export async function getSession() {
  return auth()
}

/**
 * Returns the current user, or null if not authenticated.
 * Use this when auth is optional (e.g., public pages with optional personalization).
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  const session = await getSession()
  if (!session?.user?.id) return null
  return session.user as AuthUser
}

// ─────────────────────────────────────────────────────────────────
// ASSERT — redirect on failure (for pages)
// ─────────────────────────────────────────────────────────────────

/**
 * Asserts the request is authenticated.
 * Redirects to /login if there is no valid session.
 *
 * Use at the top of every protected Server Component:
 *   const user = await requireAuth()
 */
export async function requireAuth(): Promise<AuthUser> {
  const session = await getSession()
  if (!session?.user?.id) {
    redirect("/login")
  }
  return session.user as AuthUser
}

/**
 * Asserts the user is authenticated AND has the ADMIN role.
 * Redirects to /overview if authenticated but not admin.
 */
export async function requireAdmin(): Promise<AuthUser> {
  const user = await requireAuth()
  if (user.role !== "ADMIN") {
    redirect("/overview")
  }
  return user
}

/**
 * Asserts the user holds one of the specified roles.
 * Redirects to /overview on role mismatch.
 *
 * @example
 *   const user = await requireRole("ADMIN", "STAFF")
 */
export async function requireRole(...roles: Role[]): Promise<AuthUser> {
  const user = await requireAuth()
  if (!roles.includes(user.role)) {
    redirect("/overview")
  }
  return user
}

// ─────────────────────────────────────────────────────────────────
// ASSERT — throw on failure (for server actions)
// ─────────────────────────────────────────────────────────────────

/**
 * Asserts the request is authenticated.
 * Throws UnauthorizedError (not a redirect) — use inside server actions
 * where redirect semantics would swallow the ActionResult error response.
 */
export async function assertAuth(): Promise<AuthUser> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new UnauthorizedError()
  }
  return session.user as AuthUser
}

/**
 * Asserts the user has permission to perform an action on a resource.
 * Throws ForbiddenError if denied — use in server actions after assertAuth().
 *
 * @example
 *   const user = await assertAuth()
 *   await assertPermission(user, "create", "orders")
 */
export async function assertPermission(
  user: AuthUser,
  action: Action,
  resource: Resource
): Promise<void> {
  if (!can(user, action, resource)) {
    throw new ForbiddenError(`You do not have permission to ${action} ${resource}`)
  }
}

/**
 * Combined helper: asserts auth + permission in one call.
 * Returns the user if both checks pass; throws otherwise.
 *
 * @example
 *   const user = await requirePermission("create", "orders")
 */
export async function requirePermission(action: Action, resource: Resource): Promise<AuthUser> {
  const user = await assertAuth()
  await assertPermission(user, action, resource)
  return user
}
