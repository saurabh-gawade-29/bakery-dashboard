"use server"

/**
 * delivery.actions.ts — Server actions for the Delivery Management module.
 *
 * Permissions:
 *  - create / update deliveries: ADMIN + STAFF
 *  - settings / zones: ADMIN only
 */

import { revalidatePath } from "next/cache"
import { assertAuth, assertPermission } from "@/lib/auth/session"
import { getErrorMessage } from "@/lib/utils/errors"
import { deliveryRepository } from "@/server/repositories/delivery.repository"
import {
  DeliveryFormSchema,
  UpdateDeliveryStatusSchema,
  DeliverySettingsSchema,
  DeliveryZoneSchema,
} from "@/features/deliveries/schemas/delivery.schema"
import type { ActionResult } from "@/types/api.types"
import type { DeliveryStatus, DeliveryType, DeliveryPricingMode } from "@prisma/client"

// ─── Create delivery ──────────────────────────────────────────────

export async function createDeliveryAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "create", "deliveries")

    const parsed = DeliveryFormSchema.safeParse(input)
    if (!parsed.success) {
      return {
        success: false,
        error: "Validation failed",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
      }
    }

    const d = parsed.data
    const delivery = await deliveryRepository.create({
      orderId: d.orderId,
      type: d.type as DeliveryType,
      pricingMode: d.pricingMode as DeliveryPricingMode,
      addressId: d.addressId ?? null,
      distanceKm: d.distanceKm ?? null,
      baseFeeUsed: d.baseFeeUsed ?? null,
      ratePerKmUsed: d.ratePerKmUsed ?? null,
      zoneId: d.zoneId ?? null,
      deliveryFee: d.deliveryFee,
      fuelSurcharge: d.fuelSurcharge ?? null,
      urgentFee: d.urgentFee ?? null,
      nightFee: d.nightFee ?? null,
      internalCost: d.internalCost ?? null,
      scheduledAt: d.scheduledAt ?? null,
      driverStaffId: d.driverStaffId ?? null,
      driverNotes: d.driverNotes ?? null,
      customerNotes: d.customerNotes ?? null,
    })

    revalidatePath("/deliveries")
    revalidatePath(`/orders/${d.orderId}`)
    return { success: true, data: { id: delivery.id } }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

// ─── Update delivery ──────────────────────────────────────────────

export async function updateDeliveryAction(
  id: string,
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "update", "deliveries")

    const parsed = DeliveryFormSchema.safeParse(input)
    if (!parsed.success) {
      return {
        success: false,
        error: "Validation failed",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
      }
    }

    const d = parsed.data
    await deliveryRepository.update(id, {
      type: d.type as DeliveryType,
      pricingMode: d.pricingMode as DeliveryPricingMode,
      addressId: d.addressId ?? null,
      distanceKm: d.distanceKm ?? null,
      baseFeeUsed: d.baseFeeUsed ?? null,
      ratePerKmUsed: d.ratePerKmUsed ?? null,
      zoneId: d.zoneId ?? null,
      deliveryFee: d.deliveryFee,
      fuelSurcharge: d.fuelSurcharge ?? null,
      urgentFee: d.urgentFee ?? null,
      nightFee: d.nightFee ?? null,
      internalCost: d.internalCost ?? null,
      scheduledAt: d.scheduledAt ?? null,
      driverStaffId: d.driverStaffId ?? null,
      driverNotes: d.driverNotes ?? null,
      customerNotes: d.customerNotes ?? null,
    })

    revalidatePath("/deliveries")
    revalidatePath(`/deliveries/${id}`)
    return { success: true, data: { id } }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

// ─── Update status ────────────────────────────────────────────────

export async function updateDeliveryStatusAction(
  id: string,
  input: unknown
): Promise<ActionResult> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "update", "deliveries")

    const parsed = UpdateDeliveryStatusSchema.safeParse(input)
    if (!parsed.success) {
      return {
        success: false,
        error: "Validation failed",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
      }
    }

    await deliveryRepository.updateStatus(id, parsed.data.status as DeliveryStatus, {
      deliveredAt: parsed.data.deliveredAt ?? null,
      failureReason: parsed.data.failureReason ?? null,
    })

    revalidatePath("/deliveries")
    revalidatePath(`/deliveries/${id}`)
    return { success: true, data: undefined }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

// ─── Delivery settings ────────────────────────────────────────────

export async function saveDeliverySettingsAction(input: unknown): Promise<ActionResult> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "update", "settings")

    const parsed = DeliverySettingsSchema.safeParse(input)
    if (!parsed.success) {
      return {
        success: false,
        error: "Validation failed",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
      }
    }

    await deliveryRepository.saveSettings(parsed.data)
    revalidatePath("/settings/delivery")
    return { success: true, data: undefined }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

// ─── Zone CRUD ────────────────────────────────────────────────────

export async function createZoneAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "update", "settings")

    const parsed = DeliveryZoneSchema.safeParse(input)
    if (!parsed.success) {
      return {
        success: false,
        error: "Validation failed",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
      }
    }

    const zone = await deliveryRepository.createZone(parsed.data)
    revalidatePath("/settings/delivery")
    return { success: true, data: { id: zone.id } }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

export async function updateZoneAction(id: string, input: unknown): Promise<ActionResult> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "update", "settings")

    const parsed = DeliveryZoneSchema.safeParse(input)
    if (!parsed.success) {
      return {
        success: false,
        error: "Validation failed",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
      }
    }

    await deliveryRepository.updateZone(id, parsed.data)
    revalidatePath("/settings/delivery")
    return { success: true, data: undefined }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

export async function deleteZoneAction(id: string): Promise<ActionResult> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "update", "settings")

    const result = await deliveryRepository.deleteZone(id)
    if (!result.ok) {
      return { success: false, error: result.reason ?? "Cannot delete this zone." }
    }

    revalidatePath("/settings/delivery")
    return { success: true, data: undefined }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}
