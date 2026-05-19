"use server"

/**
 * customer.actions.ts — Server actions for the Customer Management module
 *
 * Permissions (from permissions.ts):
 *  - create / update customer: ADMIN + STAFF
 *  - deactivate customer: ADMIN only
 *  - read customers: ADMIN + STAFF
 */

import { revalidatePath } from "next/cache"
import { customerRepository } from "@/server/repositories/customer.repository"
import { assertAuth, assertPermission } from "@/lib/auth/session"
import { getErrorMessage } from "@/lib/utils/errors"
import {
  CreateCustomerSchema,
  UpdateCustomerSchema,
  AddAddressSchema,
  UpdateAddressSchema,
  type CreateCustomerInput,
  type UpdateCustomerInput,
  type AddAddressInput,
  type UpdateAddressInput,
} from "@/features/customers/schemas/customer.schema"
import type { ActionResult } from "@/types/api.types"

// ─── Create ───────────────────────────────────────────────────────

export async function createCustomerAction(
  input: CreateCustomerInput
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "create", "customers")

    const parsed = CreateCustomerSchema.safeParse(input)
    if (!parsed.success) {
      return {
        success: false,
        error: "Validation failed",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
      }
    }

    const d = parsed.data

    if (d.email) {
      const taken = await customerRepository.isEmailTaken(d.email)
      if (taken) {
        return {
          success: false,
          error: "A customer with this email already exists",
          fieldErrors: { email: ["Email is already in use"] },
        }
      }
    }

    const customer = await customerRepository.create({
      name: d.name,
      email: d.email ?? null,
      phone: d.phone ?? null,
      notes: d.notes ?? null,
      tags: d.tags,
      preferredFlavors: d.preferredFlavors,
      allergies: d.allergies,
      marketingOptIn: d.marketingOptIn,
      birthday: d.birthday ?? null,
      isActive: d.isActive,
      addresses: d.addresses,
    })

    revalidatePath("/customers")
    return { success: true, data: { id: customer.id } }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

// ─── Update ───────────────────────────────────────────────────────

export async function updateCustomerAction(
  id: string,
  input: UpdateCustomerInput
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "update", "customers")

    const parsed = UpdateCustomerSchema.safeParse(input)
    if (!parsed.success) {
      return {
        success: false,
        error: "Validation failed",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
      }
    }

    const d = parsed.data

    if (d.email) {
      const taken = await customerRepository.isEmailTaken(d.email, id)
      if (taken) {
        return {
          success: false,
          error: "A customer with this email already exists",
          fieldErrors: { email: ["Email is already in use"] },
        }
      }
    }

    await customerRepository.update(id, {
      name: d.name,
      email: d.email !== undefined ? (d.email ?? null) : undefined,
      phone: d.phone !== undefined ? (d.phone ?? null) : undefined,
      notes: d.notes !== undefined ? (d.notes ?? null) : undefined,
      tags: d.tags,
      preferredFlavors: d.preferredFlavors,
      allergies: d.allergies,
      marketingOptIn: d.marketingOptIn,
      birthday: d.birthday !== undefined ? (d.birthday ?? null) : undefined,
      isActive: d.isActive,
      addresses: d.addresses ?? [],
    })

    revalidatePath("/customers")
    revalidatePath(`/customers/${id}`)
    return { success: true, data: { id } }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

// ─── Deactivate / Reactivate ──────────────────────────────────────

export async function deactivateCustomerAction(id: string): Promise<ActionResult> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "delete", "customers")

    await customerRepository.deactivate(id)
    revalidatePath("/customers")
    revalidatePath(`/customers/${id}`)
    return { success: true, data: undefined }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

export async function reactivateCustomerAction(id: string): Promise<ActionResult> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "update", "customers")

    await customerRepository.reactivate(id)
    revalidatePath("/customers")
    revalidatePath(`/customers/${id}`)
    return { success: true, data: undefined }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

// ─── Address actions ──────────────────────────────────────────────

export async function addAddressAction(
  customerId: string,
  input: AddAddressInput
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "update", "customers")

    const parsed = AddAddressSchema.safeParse(input)
    if (!parsed.success) {
      return {
        success: false,
        error: "Validation failed",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
      }
    }

    const addr = await customerRepository.addAddress(customerId, parsed.data)
    revalidatePath(`/customers/${customerId}`)
    return { success: true, data: { id: addr.id } }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

export async function updateAddressAction(
  customerId: string,
  addressId: string,
  input: UpdateAddressInput
): Promise<ActionResult> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "update", "customers")

    const parsed = UpdateAddressSchema.safeParse(input)
    if (!parsed.success) {
      return {
        success: false,
        error: "Validation failed",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
      }
    }

    await customerRepository.updateAddress(addressId, parsed.data)
    revalidatePath(`/customers/${customerId}`)
    return { success: true, data: undefined }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

export async function setDefaultAddressAction(
  customerId: string,
  addressId: string
): Promise<ActionResult> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "update", "customers")

    await customerRepository.setDefaultAddress(customerId, addressId)
    revalidatePath(`/customers/${customerId}`)
    return { success: true, data: undefined }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}

export async function removeAddressAction(
  customerId: string,
  addressId: string
): Promise<ActionResult> {
  try {
    const user = await assertAuth()
    await assertPermission(user, "update", "customers")

    const result = await customerRepository.removeAddress(addressId)
    if (!result.ok) {
      return { success: false, error: result.reason ?? "Cannot remove this address" }
    }

    revalidatePath(`/customers/${customerId}`)
    return { success: true, data: undefined }
  } catch (err) {
    return { success: false, error: getErrorMessage(err) }
  }
}
