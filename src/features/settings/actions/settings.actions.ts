"use server"

import { revalidatePath } from "next/cache"
import { assertAuth, assertPermission } from "@/lib/auth/session"
import { db } from "@/server/db"
import type { ActionResult } from "@/types/api.types"
import {
  ProfileSchema,
  BrandingSchema,
  PricingSchema,
  UpdateUserRoleSchema,
} from "@/features/settings/schemas/settings.schema"

// ─── Profile ─────────────────────────────────────────────────────

export async function saveProfileAction(input: unknown): Promise<ActionResult<void>> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "update", "settings")

    const data = ProfileSchema.safeParse(input)
    if (!data.success) {
      return { success: false, error: data.error.errors[0]?.message ?? "Invalid input" }
    }

    await db.businessSettings.upsert({
      where: { id: "singleton" },
      create: { id: "singleton", ...data.data },
      update: data.data,
    })

    revalidatePath("/settings/profile")
    revalidatePath("/settings")
    return { success: true, data: undefined }
  } catch (err) {
    console.error("[settings] saveProfileAction:", err)
    return { success: false, error: "Failed to save profile" }
  }
}

// ─── Branding ─────────────────────────────────────────────────────

export async function saveBrandingAction(input: unknown): Promise<ActionResult<void>> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "update", "settings")

    const data = BrandingSchema.safeParse(input)
    if (!data.success) {
      return { success: false, error: data.error.errors[0]?.message ?? "Invalid input" }
    }

    await db.businessSettings.upsert({
      where: { id: "singleton" },
      create: { id: "singleton", ...data.data },
      update: data.data,
    })

    revalidatePath("/settings/branding")
    return { success: true, data: undefined }
  } catch (err) {
    console.error("[settings] saveBrandingAction:", err)
    return { success: false, error: "Failed to save branding" }
  }
}

// ─── Pricing ──────────────────────────────────────────────────────

export async function savePricingAction(input: unknown): Promise<ActionResult<void>> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "update", "settings")

    const data = PricingSchema.safeParse(input)
    if (!data.success) {
      return { success: false, error: data.error.errors[0]?.message ?? "Invalid input" }
    }

    await db.businessSettings.upsert({
      where: { id: "singleton" },
      create: { id: "singleton", ...data.data },
      update: data.data,
    })

    revalidatePath("/settings/pricing")
    return { success: true, data: undefined }
  } catch (err) {
    console.error("[settings] savePricingAction:", err)
    return { success: false, error: "Failed to save pricing settings" }
  }
}

// ─── User management ──────────────────────────────────────────────

export async function updateUserRoleAction(input: unknown): Promise<ActionResult<void>> {
  try {
    const currentUser = await assertAuth()
    await assertPermission(currentUser, "update", "users")

    const data = UpdateUserRoleSchema.safeParse(input)
    if (!data.success) {
      return { success: false, error: data.error.errors[0]?.message ?? "Invalid input" }
    }

    // Prevent demoting yourself
    if (data.data.userId === currentUser.id && data.data.role !== "ADMIN") {
      return { success: false, error: "You cannot change your own role" }
    }

    await db.user.update({
      where: { id: data.data.userId },
      data: { role: data.data.role, isActive: data.data.isActive },
    })

    revalidatePath("/settings/users")
    return { success: true, data: undefined }
  } catch (err) {
    console.error("[settings] updateUserRoleAction:", err)
    return { success: false, error: "Failed to update user" }
  }
}
