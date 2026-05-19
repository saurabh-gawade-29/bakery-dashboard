/**
 * delivery.repository.ts — All database access for Deliveries, DeliveryZones,
 * and the delivery-related slice of BusinessSettings.
 *
 * Never import from client components or pages.
 * All Decimal/Date values serialized here.
 */

import { db } from "@/server/db"
import type { DeliveryStatus, DeliveryType, DeliveryPricingMode, Prisma } from "@prisma/client"
import { computeDeliveryProfitLoss } from "@/features/deliveries/lib/delivery.calculations"

// ─── Serialized output types ──────────────────────────────────────

export type DeliveryZoneRow = {
  id: string
  name: string
  description: string | null
  minKm: number | null
  maxKm: number | null
  flatFee: number
  isActive: boolean
  sortOrder: number
  deliveryCount: number
  createdAt: string
  updatedAt: string
}

export type DeliverySummary = {
  id: string
  orderId: string
  orderNumber: string
  customerName: string
  type: DeliveryType
  status: DeliveryStatus
  pricingMode: DeliveryPricingMode
  addressLine: string | null
  distanceKm: number | null
  deliveryFee: number
  internalCost: number | null
  profitLoss: number | null
  scheduledAt: string | null
  deliveredAt: string | null
  driverName: string | null
  createdAt: string
  updatedAt: string
}

export type DeliveryDetail = {
  id: string
  orderId: string
  orderNumber: string
  customerId: string
  customerName: string
  customerEmail: string | null
  customerPhone: string | null
  type: DeliveryType
  status: DeliveryStatus
  pricingMode: DeliveryPricingMode

  // Pricing
  deliveryFee: number
  baseFeeUsed: number | null
  ratePerKmUsed: number | null
  distanceKm: number | null
  zoneId: string | null
  zoneName: string | null
  zoneFlatFee: number | null
  fuelSurcharge: number | null
  urgentFee: number | null
  nightFee: number | null
  internalCost: number | null
  profitLoss: number | null

  // Address
  addressId: string | null
  address: {
    label: string
    line1: string
    line2: string | null
    city: string
    county: string | null
    postcode: string
    country: string
  } | null
  addressSnapshot: Prisma.JsonValue | null

  // Schedule + driver
  scheduledAt: string | null
  driverStaffId: string | null
  driverName: string | null
  deliveredAt: string | null
  driverNotes: string | null
  customerNotes: string | null
  failureReason: string | null

  createdAt: string
  updatedAt: string
}

export type DeliverySettings = {
  defaultDeliveryMode: DeliveryPricingMode
  defaultFlatDeliveryFee: number
  distanceBaseFee: number
  distanceRatePerKm: number
  bakeryAddressForGeo: string | null
  deliveryFuelSurcharge: number
  deliveryUrgentFee: number
  deliveryNightFee: number
  deliveryNightFeeStartHour: number
  deliveryNightFeeEndHour: number
  deliveryInternalCostPerKm: number
}

export type OrderWithoutDelivery = {
  id: string
  orderNumber: string
  customerName: string
  status: string
  eventDate: string | null
}

// ─── Helpers ──────────────────────────────────────────────────────

function formatAddressLine(
  addr: {
    line1: string
    line2: string | null
    city: string
    postcode: string
  } | null
): string | null {
  if (!addr) return null
  const parts = [addr.line1, addr.line2, addr.city, addr.postcode].filter(Boolean)
  return parts.join(", ")
}

const DELIVERY_LIST_SELECT = {
  id: true,
  orderId: true,
  type: true,
  status: true,
  pricingMode: true,
  distanceKm: true,
  deliveryFee: true,
  internalCost: true,
  scheduledAt: true,
  deliveredAt: true,
  createdAt: true,
  updatedAt: true,
  order: {
    select: {
      orderNumber: true,
      customer: { select: { name: true } },
    },
  },
  address: {
    select: { line1: true, line2: true, city: true, postcode: true },
  },
  driver: { select: { name: true } },
} satisfies Prisma.DeliverySelect

// ─── Repository ───────────────────────────────────────────────────

export const deliveryRepository = {
  // ── findMany ────────────────────────────────────────────────────

  async findMany(opts?: {
    status?: DeliveryStatus
    type?: DeliveryType
    search?: string
  }): Promise<DeliverySummary[]> {
    const where: Prisma.DeliveryWhereInput = {
      type: opts?.type ?? "DELIVERY", // default: only show deliveries, not pickups
    }

    if (opts?.type !== undefined) where.type = opts.type // allow explicit override
    if (opts?.status) where.status = opts.status

    if (opts?.search) {
      const q = opts.search.trim()
      where.OR = [
        { order: { orderNumber: { contains: q } } },
        { order: { customer: { name: { contains: q } } } },
        { driver: { name: { contains: q } } },
      ]
    }

    const rows = await db.delivery.findMany({
      where,
      orderBy: { scheduledAt: "asc" },
      select: DELIVERY_LIST_SELECT,
    })

    return rows.map((d) => {
      const fee = Number(d.deliveryFee)
      const internal = d.internalCost ? Number(d.internalCost) : null
      const profitLoss = internal !== null ? computeDeliveryProfitLoss(fee, internal) : null
      return {
        id: d.id,
        orderId: d.orderId,
        orderNumber: d.order.orderNumber,
        customerName: d.order.customer.name,
        type: d.type,
        status: d.status,
        pricingMode: d.pricingMode,
        addressLine: formatAddressLine(d.address),
        distanceKm: d.distanceKm ? Number(d.distanceKm) : null,
        deliveryFee: fee,
        internalCost: internal,
        profitLoss,
        scheduledAt: d.scheduledAt?.toISOString() ?? null,
        deliveredAt: d.deliveredAt?.toISOString() ?? null,
        driverName: d.driver?.name ?? null,
        createdAt: d.createdAt.toISOString(),
        updatedAt: d.updatedAt.toISOString(),
      }
    })
  },

  // ── findById ────────────────────────────────────────────────────

  async findById(id: string): Promise<DeliveryDetail | null> {
    const d = await db.delivery.findUnique({
      where: { id },
      select: {
        id: true,
        orderId: true,
        type: true,
        status: true,
        pricingMode: true,
        deliveryFee: true,
        baseFeeUsed: true,
        ratePerKmUsed: true,
        distanceKm: true,
        zoneId: true,
        zone: { select: { name: true, flatFee: true } },
        fuelSurcharge: true,
        urgentFee: true,
        nightFee: true,
        internalCost: true,
        addressId: true,
        addressSnapshot: true,
        address: {
          select: {
            label: true,
            line1: true,
            line2: true,
            city: true,
            county: true,
            postcode: true,
            country: true,
          },
        },
        scheduledAt: true,
        driverStaffId: true,
        driver: { select: { name: true } },
        deliveredAt: true,
        driverNotes: true,
        customerNotes: true,
        failureReason: true,
        createdAt: true,
        updatedAt: true,
        order: {
          select: {
            orderNumber: true,
            customer: {
              select: { id: true, name: true, email: true, phone: true },
            },
          },
        },
      },
    })

    if (!d) return null

    const fee = Number(d.deliveryFee)
    const internal = d.internalCost ? Number(d.internalCost) : null
    const profitLoss = internal !== null ? computeDeliveryProfitLoss(fee, internal) : null

    return {
      id: d.id,
      orderId: d.orderId,
      orderNumber: d.order.orderNumber,
      customerId: d.order.customer.id,
      customerName: d.order.customer.name,
      customerEmail: d.order.customer.email,
      customerPhone: d.order.customer.phone,
      type: d.type,
      status: d.status,
      pricingMode: d.pricingMode,
      deliveryFee: fee,
      baseFeeUsed: d.baseFeeUsed ? Number(d.baseFeeUsed) : null,
      ratePerKmUsed: d.ratePerKmUsed ? Number(d.ratePerKmUsed) : null,
      distanceKm: d.distanceKm ? Number(d.distanceKm) : null,
      zoneId: d.zoneId,
      zoneName: d.zone?.name ?? null,
      zoneFlatFee: d.zone?.flatFee ? Number(d.zone.flatFee) : null,
      fuelSurcharge: d.fuelSurcharge ? Number(d.fuelSurcharge) : null,
      urgentFee: d.urgentFee ? Number(d.urgentFee) : null,
      nightFee: d.nightFee ? Number(d.nightFee) : null,
      internalCost: internal,
      profitLoss,
      addressId: d.addressId,
      address: d.address,
      addressSnapshot: d.addressSnapshot,
      scheduledAt: d.scheduledAt?.toISOString() ?? null,
      driverStaffId: d.driverStaffId,
      driverName: d.driver?.name ?? null,
      deliveredAt: d.deliveredAt?.toISOString() ?? null,
      driverNotes: d.driverNotes,
      customerNotes: d.customerNotes,
      failureReason: d.failureReason,
      createdAt: d.createdAt.toISOString(),
      updatedAt: d.updatedAt.toISOString(),
    }
  },

  // ── create ───────────────────────────────────────────────────────

  async create(data: {
    orderId: string
    type: DeliveryType
    pricingMode: DeliveryPricingMode
    addressId?: string | null
    distanceKm?: number | null
    baseFeeUsed?: number | null
    ratePerKmUsed?: number | null
    zoneId?: string | null
    deliveryFee: number
    fuelSurcharge?: number | null
    urgentFee?: number | null
    nightFee?: number | null
    internalCost?: number | null
    scheduledAt?: string | null
    driverStaffId?: string | null
    driverNotes?: string | null
    customerNotes?: string | null
  }): Promise<DeliveryDetail> {
    // Snapshot the address
    let addressSnapshot: Prisma.JsonValue | null = null
    if (data.addressId) {
      const addr = await db.customerAddress.findUnique({
        where: { id: data.addressId },
        select: {
          label: true,
          line1: true,
          line2: true,
          city: true,
          county: true,
          postcode: true,
          country: true,
        },
      })
      addressSnapshot = (addr as Prisma.JsonValue) ?? null
    }

    const delivery = await db.$transaction(async (tx) => {
      const d = await tx.delivery.create({
        data: {
          orderId: data.orderId,
          type: data.type,
          pricingMode: data.pricingMode,
          addressId: data.addressId ?? null,
          addressSnapshot: addressSnapshot as any,
          distanceKm: data.distanceKm ?? null,
          baseFeeUsed: data.baseFeeUsed ?? null,
          ratePerKmUsed: data.ratePerKmUsed ?? null,
          zoneId: data.zoneId ?? null,
          deliveryFee: data.deliveryFee,
          fuelSurcharge: data.fuelSurcharge ?? null,
          urgentFee: data.urgentFee ?? null,
          nightFee: data.nightFee ?? null,
          internalCost: data.internalCost ?? null,
          scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : null,
          driverStaffId: data.driverStaffId ?? null,
          driverNotes: data.driverNotes ?? null,
          customerNotes: data.customerNotes ?? null,
          status: "SCHEDULED",
        },
        select: { id: true },
      })

      // Sync deliveryFee to the order
      await tx.order.update({
        where: { id: data.orderId },
        data: { deliveryFee: data.deliveryFee },
      })

      return d
    })

    return (await deliveryRepository.findById(delivery.id))!
  },

  // ── update ───────────────────────────────────────────────────────

  async update(
    id: string,
    data: {
      type?: DeliveryType
      pricingMode?: DeliveryPricingMode
      addressId?: string | null
      distanceKm?: number | null
      baseFeeUsed?: number | null
      ratePerKmUsed?: number | null
      zoneId?: string | null
      deliveryFee?: number
      fuelSurcharge?: number | null
      urgentFee?: number | null
      nightFee?: number | null
      internalCost?: number | null
      scheduledAt?: string | null
      driverStaffId?: string | null
      driverNotes?: string | null
      customerNotes?: string | null
    }
  ): Promise<DeliveryDetail> {
    // Re-snapshot address if changed
    let addressSnapshot: Prisma.JsonValue | undefined = undefined
    if (data.addressId !== undefined) {
      if (data.addressId) {
        const addr = await db.customerAddress.findUnique({
          where: { id: data.addressId },
          select: {
            label: true,
            line1: true,
            line2: true,
            city: true,
            county: true,
            postcode: true,
            country: true,
          },
        })
        addressSnapshot = (addr as Prisma.JsonValue) ?? null
      } else {
        addressSnapshot = null
      }
    }

    await db.$transaction(async (tx) => {
      await tx.delivery.update({
        where: { id },
        data: {
          type: data.type,
          pricingMode: data.pricingMode,
          ...(data.addressId !== undefined ? { addressId: data.addressId } : {}),
          ...(addressSnapshot !== undefined ? { addressSnapshot: addressSnapshot as any } : {}),
          distanceKm: data.distanceKm !== undefined ? data.distanceKm : undefined,
          baseFeeUsed: data.baseFeeUsed !== undefined ? data.baseFeeUsed : undefined,
          ratePerKmUsed: data.ratePerKmUsed !== undefined ? data.ratePerKmUsed : undefined,
          zoneId: data.zoneId !== undefined ? data.zoneId : undefined,
          deliveryFee: data.deliveryFee !== undefined ? data.deliveryFee : undefined,
          fuelSurcharge: data.fuelSurcharge !== undefined ? data.fuelSurcharge : undefined,
          urgentFee: data.urgentFee !== undefined ? data.urgentFee : undefined,
          nightFee: data.nightFee !== undefined ? data.nightFee : undefined,
          internalCost: data.internalCost !== undefined ? data.internalCost : undefined,
          scheduledAt:
            data.scheduledAt !== undefined
              ? data.scheduledAt
                ? new Date(data.scheduledAt)
                : null
              : undefined,
          driverStaffId: data.driverStaffId !== undefined ? data.driverStaffId : undefined,
          driverNotes: data.driverNotes !== undefined ? data.driverNotes : undefined,
          customerNotes: data.customerNotes !== undefined ? data.customerNotes : undefined,
        } as any,
      })

      // Sync deliveryFee to the order if changed
      if (data.deliveryFee !== undefined) {
        const delivery = await tx.delivery.findUnique({
          where: { id },
          select: { orderId: true },
        })
        if (delivery) {
          await tx.order.update({
            where: { id: delivery.orderId },
            data: { deliveryFee: data.deliveryFee },
          })
        }
      }
    })

    return (await deliveryRepository.findById(id))!
  },

  // ── updateStatus ─────────────────────────────────────────────────

  async updateStatus(
    id: string,
    status: DeliveryStatus,
    opts?: {
      deliveredAt?: string | null
      failureReason?: string | null
    }
  ): Promise<DeliveryDetail> {
    await db.delivery.update({
      where: { id },
      data: {
        status,
        deliveredAt:
          status === "DELIVERED" && opts?.deliveredAt
            ? new Date(opts.deliveredAt)
            : status === "DELIVERED"
              ? new Date()
              : undefined,
        failureReason: opts?.failureReason ?? null,
      },
    })
    return (await deliveryRepository.findById(id))!
  },

  // ── getOrdersWithoutDelivery ──────────────────────────────────────

  async getOrdersWithoutDelivery(): Promise<OrderWithoutDelivery[]> {
    const orders = await db.order.findMany({
      where: {
        delivery: null,
        status: { notIn: ["CANCELLED", "COMPLETED"] },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        orderNumber: true,
        status: true,
        eventDate: true,
        customer: { select: { name: true } },
      },
    })

    return orders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      customerName: o.customer.name,
      status: o.status,
      eventDate: o.eventDate?.toISOString() ?? null,
    }))
  },

  // ── getDeliveryZones ─────────────────────────────────────────────

  async getDeliveryZones(): Promise<DeliveryZoneRow[]> {
    const zones = await db.deliveryZone.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        description: true,
        minKm: true,
        maxKm: true,
        flatFee: true,
        isActive: true,
        sortOrder: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: { deliveries: true } },
      },
    })

    return zones.map((z) => ({
      id: z.id,
      name: z.name,
      description: z.description,
      minKm: z.minKm ? Number(z.minKm) : null,
      maxKm: z.maxKm ? Number(z.maxKm) : null,
      flatFee: Number(z.flatFee),
      isActive: z.isActive,
      sortOrder: z.sortOrder,
      deliveryCount: z._count.deliveries,
      createdAt: z.createdAt.toISOString(),
      updatedAt: z.updatedAt.toISOString(),
    }))
  },

  // ── zone CRUD ────────────────────────────────────────────────────

  async createZone(data: {
    name: string
    description?: string | null
    minKm?: number | null
    maxKm?: number | null
    flatFee: number
    isActive: boolean
    sortOrder: number
  }): Promise<DeliveryZoneRow> {
    const z = await db.deliveryZone.create({
      data: {
        name: data.name,
        description: data.description ?? null,
        minKm: data.minKm ?? null,
        maxKm: data.maxKm ?? null,
        flatFee: data.flatFee,
        isActive: data.isActive,
        sortOrder: data.sortOrder,
      },
      select: {
        id: true,
        name: true,
        description: true,
        minKm: true,
        maxKm: true,
        flatFee: true,
        isActive: true,
        sortOrder: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: { deliveries: true } },
      },
    })
    return {
      id: z.id,
      name: z.name,
      description: z.description,
      minKm: z.minKm ? Number(z.minKm) : null,
      maxKm: z.maxKm ? Number(z.maxKm) : null,
      flatFee: Number(z.flatFee),
      isActive: z.isActive,
      sortOrder: z.sortOrder,
      deliveryCount: z._count.deliveries,
      createdAt: z.createdAt.toISOString(),
      updatedAt: z.updatedAt.toISOString(),
    }
  },

  async updateZone(
    id: string,
    data: {
      name?: string
      description?: string | null
      minKm?: number | null
      maxKm?: number | null
      flatFee?: number
      isActive?: boolean
      sortOrder?: number
    }
  ): Promise<DeliveryZoneRow> {
    const z = await db.deliveryZone.update({
      where: { id },
      data,
      select: {
        id: true,
        name: true,
        description: true,
        minKm: true,
        maxKm: true,
        flatFee: true,
        isActive: true,
        sortOrder: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: { deliveries: true } },
      },
    })
    return {
      id: z.id,
      name: z.name,
      description: z.description,
      minKm: z.minKm ? Number(z.minKm) : null,
      maxKm: z.maxKm ? Number(z.maxKm) : null,
      flatFee: Number(z.flatFee),
      isActive: z.isActive,
      sortOrder: z.sortOrder,
      deliveryCount: z._count.deliveries,
      createdAt: z.createdAt.toISOString(),
      updatedAt: z.updatedAt.toISOString(),
    }
  },

  async deleteZone(id: string): Promise<{ ok: boolean; reason?: string }> {
    const count = await db.delivery.count({ where: { zoneId: id } })
    if (count > 0) {
      return {
        ok: false,
        reason: `This zone has been used in ${count} delivery record(s) and cannot be deleted. Deactivate it instead.`,
      }
    }
    await db.deliveryZone.delete({ where: { id } })
    return { ok: true }
  },

  // ── settings ─────────────────────────────────────────────────────

  async getSettings(): Promise<DeliverySettings | null> {
    const s = await db.businessSettings.findUnique({
      where: { id: "singleton" },
      select: {
        defaultDeliveryMode: true,
        defaultFlatDeliveryFee: true,
        distanceBaseFee: true,
        distanceRatePerKm: true,
        bakeryAddressForGeo: true,
        deliveryFuelSurcharge: true,
        deliveryUrgentFee: true,
        deliveryNightFee: true,
        deliveryNightFeeStartHour: true,
        deliveryNightFeeEndHour: true,
        deliveryInternalCostPerKm: true,
      },
    })

    if (!s) return null

    return {
      defaultDeliveryMode: s.defaultDeliveryMode,
      defaultFlatDeliveryFee: Number(s.defaultFlatDeliveryFee),
      distanceBaseFee: Number(s.distanceBaseFee),
      distanceRatePerKm: Number(s.distanceRatePerKm),
      bakeryAddressForGeo: s.bakeryAddressForGeo,
      deliveryFuelSurcharge: Number(s.deliveryFuelSurcharge),
      deliveryUrgentFee: Number(s.deliveryUrgentFee),
      deliveryNightFee: Number(s.deliveryNightFee),
      deliveryNightFeeStartHour: s.deliveryNightFeeStartHour,
      deliveryNightFeeEndHour: s.deliveryNightFeeEndHour,
      deliveryInternalCostPerKm: Number(s.deliveryInternalCostPerKm),
    }
  },

  async saveSettings(data: {
    defaultDeliveryMode?: string
    defaultFlatDeliveryFee?: number
    distanceBaseFee?: number
    distanceRatePerKm?: number
    bakeryAddressForGeo?: string | null
    deliveryFuelSurcharge?: number
    deliveryUrgentFee?: number
    deliveryNightFee?: number
    deliveryNightFeeStartHour?: number
    deliveryNightFeeEndHour?: number
    deliveryInternalCostPerKm?: number
  }): Promise<void> {
    await db.businessSettings.upsert({
      where: { id: "singleton" },
      create: { id: "singleton", ...data } as any,
      update: {
        ...data,
        defaultDeliveryMode: data.defaultDeliveryMode as DeliveryPricingMode | undefined,
      },
    })
  },
}
