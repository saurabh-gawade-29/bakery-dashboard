/**
 * user.repository.ts — All database access for the User entity
 *
 * Called by:
 *  - features/auth/actions/auth.actions.ts
 *  - features/settings/actions/settings.actions.ts (user management)
 *
 * Never import this from client components or pages.
 */

import { db } from "@/server/db"
import type { Role, Prisma } from "@prisma/client"

// ─── Public type ────────────────────────────────────────────────

export type SafeUser = {
  id: string
  name: string
  email: string
  role: Role
  isActive: boolean
  avatarUrl: string | null
  lastLoginAt: Date | null
  createdAt: Date
}

const SAFE_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  avatarUrl: true,
  lastLoginAt: true,
  createdAt: true,
} satisfies Prisma.UserSelect

// ─── Read ────────────────────────────────────────────────────────

export const userRepository = {
  /**
   * Find a single user by ID — returns SafeUser (no passwordHash).
   */
  findById: (id: string): Promise<SafeUser | null> =>
    db.user.findUnique({ where: { id }, select: SAFE_USER_SELECT }),

  /**
   * Find a user by email — returns SafeUser (no passwordHash).
   */
  findByEmail: (email: string): Promise<SafeUser | null> =>
    db.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      select: SAFE_USER_SELECT,
    }),

  /**
   * List all users (for the admin user management page).
   */
  findMany: (): Promise<SafeUser[]> =>
    db.user.findMany({
      select: SAFE_USER_SELECT,
      orderBy: [{ role: "asc" }, { name: "asc" }],
    }),

  /**
   * Create a new user with a hashed password.
   * The caller is responsible for hashing the password before calling this.
   */
  create: (data: {
    name: string
    email: string
    passwordHash: string
    role: Role
  }): Promise<SafeUser> =>
    db.user.create({
      data: {
        ...data,
        email: data.email.toLowerCase().trim(),
      },
      select: SAFE_USER_SELECT,
    }),

  /**
   * Update user profile fields (not password — use updatePassword for that).
   */
  update: (
    id: string,
    data: Partial<{ name: string; email: string; role: Role; avatarUrl: string }>
  ): Promise<SafeUser> => db.user.update({ where: { id }, data, select: SAFE_USER_SELECT }),

  /**
   * Deactivate a user (soft delete).
   * Never hard-delete users — historical records (orders, invoices) reference them.
   */
  deactivate: (id: string): Promise<SafeUser> =>
    db.user.update({ where: { id }, data: { isActive: false }, select: SAFE_USER_SELECT }),

  /**
   * Reactivate a previously deactivated user.
   */
  activate: (id: string): Promise<SafeUser> =>
    db.user.update({ where: { id }, data: { isActive: true }, select: SAFE_USER_SELECT }),

  /**
   * Update the password hash for a user.
   * Only called by auth.actions.ts — caller must hash the password first.
   */
  updatePasswordHash: (id: string, passwordHash: string): Promise<void> =>
    db.user
      .update({ where: { id }, data: { passwordHash }, select: { id: true } })
      .then(() => undefined),

  /**
   * Check if an email is already in use (by any user other than `excludeId`).
   */
  isEmailTaken: async (email: string, excludeId?: string): Promise<boolean> => {
    const user = await db.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      select: { id: true },
    })
    if (!user) return false
    if (excludeId && user.id === excludeId) return false
    return true
  },
}
