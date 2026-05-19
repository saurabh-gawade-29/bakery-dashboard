/**
 * delivery.queries.ts — Server-side data fetching for the delivery module.
 * Run inside React Server Components. NOT server actions.
 */

import { deliveryRepository } from "@/server/repositories/delivery.repository"
import type {
  DeliverySummary,
  DeliveryDetail,
  DeliveryZoneRow,
  DeliverySettings,
  OrderWithoutDelivery,
} from "@/server/repositories/delivery.repository"
import type { DeliveryStatus, DeliveryType } from "@prisma/client"
import { db } from "@/server/db"

export type {
  DeliverySummary,
  DeliveryDetail,
  DeliveryZoneRow,
  DeliverySettings,
  OrderWithoutDelivery,
}

export type CustomerAddressOption = {
  id: string
  label: string
  line1: string
  city: string
  postcode: string
  isDefault: boolean
}

export async function getDeliveries(opts?: {
  status?: DeliveryStatus
  type?: DeliveryType
  search?: string
}): Promise<DeliverySummary[]> {
  return deliveryRepository.findMany(opts)
}

export async function getDelivery(id: string): Promise<DeliveryDetail | null> {
  return deliveryRepository.findById(id)
}

export async function getDeliveryZones(): Promise<DeliveryZoneRow[]> {
  return deliveryRepository.getDeliveryZones()
}

export async function getDeliverySettings(): Promise<DeliverySettings | null> {
  return deliveryRepository.getSettings()
}

export async function getOrdersWithoutDelivery(): Promise<OrderWithoutDelivery[]> {
  return deliveryRepository.getOrdersWithoutDelivery()
}

/** Customer addresses for the delivery form address selector. */
export async function getCustomerAddresses(customerId: string): Promise<CustomerAddressOption[]> {
  const addresses = await db.customerAddress.findMany({
    where: { customerId },
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
    select: {
      id: true,
      label: true,
      line1: true,
      city: true,
      postcode: true,
      isDefault: true,
    },
  })
  return addresses
}
