/**
 * customer.repository.ts — All database access for Customers and CustomerAddresses
 *
 * Called by:
 *  - features/customers/queries/customer.queries.ts
 *  - features/customers/actions/customer.actions.ts
 *
 * Never import this from client components or pages.
 * All Decimal/Date values are serialized to number/string here.
 */

import { db } from "@/server/db"
import type { OrderStatus, Prisma, PrismaClient } from "@prisma/client"

type TxClient = Omit<
  PrismaClient,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>

// ─── Serialized output types ──────────────────────────────────────

export type AddressRow = {
  id: string
  label: string
  line1: string
  line2: string | null
  city: string
  county: string | null
  postcode: string
  country: string
  isDefault: boolean
  createdAt: string
  updatedAt: string
}

export type CustomerSummary = {
  id: string
  name: string
  email: string | null
  phone: string | null
  isActive: boolean
  totalOrders: number
  lifetimeValue: number
  tags: string[]
  defaultCity: string | null
  createdAt: string
  updatedAt: string
}

export type CustomerDetail = CustomerSummary & {
  notes: string | null
  birthday: string | null // ISO date "YYYY-MM-DD" or null
  preferredFlavors: string[]
  allergies: string[]
  marketingOptIn: boolean
  addresses: AddressRow[]
}

export type CustomerOrderSummary = {
  id: string
  orderNumber: string
  status: OrderStatus
  eventDate: string | null
  totalAmount: number | null
  itemCount: number
  createdAt: string
}

export type CustomerSearchResult = {
  id: string
  name: string
  email: string | null
  phone: string | null
  defaultCity: string | null
}

// ─── Helpers ──────────────────────────────────────────────────────

function serializeAddress(a: {
  id: string
  label: string
  line1: string
  line2: string | null
  city: string
  county: string | null
  postcode: string
  country: string
  isDefault: boolean
  createdAt: Date
  updatedAt: Date
}): AddressRow {
  return {
    id: a.id,
    label: a.label,
    line1: a.line1,
    line2: a.line2,
    city: a.city,
    county: a.county,
    postcode: a.postcode,
    country: a.country,
    isDefault: a.isDefault,
    createdAt: a.createdAt.toISOString(),
    updatedAt: a.updatedAt.toISOString(),
  }
}

function serializeSummary(
  c: Prisma.CustomerGetPayload<{
    select: typeof CUSTOMER_SUMMARY_SELECT
  }>
): CustomerSummary {
  const defaultAddr = c.addresses.find((a) => a.isDefault) ?? c.addresses[0] ?? null
  return {
    id: c.id,
    name: c.name,
    email: c.email,
    phone: c.phone,
    isActive: c.isActive,
    totalOrders: c.totalOrders,
    lifetimeValue: Number(c.lifetimeValue),
    tags: c.tags as string[],
    defaultCity: defaultAddr?.city ?? null,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  }
}

// ─── Prisma selects ───────────────────────────────────────────────

const CUSTOMER_SUMMARY_SELECT = {
  id: true,
  name: true,
  email: true,
  phone: true,
  isActive: true,
  totalOrders: true,
  lifetimeValue: true,
  tags: true,
  createdAt: true,
  updatedAt: true,
  addresses: {
    select: { id: true, city: true, isDefault: true },
    orderBy: { isDefault: "desc" as const },
    take: 1,
  },
} satisfies Prisma.CustomerSelect

const ADDRESS_SELECT = {
  id: true,
  label: true,
  line1: true,
  line2: true,
  city: true,
  county: true,
  postcode: true,
  country: true,
  isDefault: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.CustomerAddressSelect

// ─── Address sync helper ──────────────────────────────────────────

type AddressInput = {
  id?: string
  label: string
  line1: string
  line2?: string
  city: string
  county?: string
  postcode: string
  country: string
  isDefault: boolean
}

async function syncAddresses(
  tx: TxClient,
  customerId: string,
  incoming: AddressInput[]
): Promise<void> {
  // Get existing address IDs
  const existing = await tx.customerAddress.findMany({
    where: { customerId },
    select: { id: true },
  })
  const existingIds = new Set(existing.map((a) => a.id))
  const incomingIds = new Set(incoming.filter((a) => a.id).map((a) => a.id!))

  // Delete addresses removed from the form (only if no deliveries reference them)
  for (const existingId of existingIds) {
    if (incomingIds.has(existingId)) continue
    const deliveryCount = await tx.delivery.count({ where: { addressId: existingId } })
    if (deliveryCount === 0) {
      await tx.customerAddress.delete({ where: { id: existingId } })
    }
  }

  // Upsert incoming addresses
  for (let i = 0; i < incoming.length; i++) {
    const addr = incoming[i]
    const data = {
      label: addr.label,
      line1: addr.line1,
      line2: addr.line2 || null,
      city: addr.city,
      county: addr.county || null,
      postcode: addr.postcode,
      country: addr.country,
      isDefault: addr.isDefault,
    }

    if (addr.id && existingIds.has(addr.id)) {
      await tx.customerAddress.update({ where: { id: addr.id }, data })
    } else {
      await tx.customerAddress.create({ data: { ...data, customerId } })
    }
  }

  // If no explicit default set, make the first address default
  if (incoming.length > 0 && !incoming.some((a) => a.isDefault)) {
    const first = await tx.customerAddress.findFirst({
      where: { customerId },
      orderBy: { createdAt: "asc" },
    })
    if (first) {
      await tx.customerAddress.update({ where: { id: first.id }, data: { isDefault: true } })
    }
  }
}

// ─── Repository ───────────────────────────────────────────────────

export const customerRepository = {
  // ── findMany ────────────────────────────────────────────────────

  async findMany(opts?: {
    search?: string
    includeInactive?: boolean
  }): Promise<CustomerSummary[]> {
    const where: Prisma.CustomerWhereInput = {}

    if (!opts?.includeInactive) where.isActive = true

    if (opts?.search) {
      const q = opts.search.trim()
      where.OR = [{ name: { contains: q } }, { email: { contains: q } }, { phone: { contains: q } }]
    }

    const rows = await db.customer.findMany({
      where,
      orderBy: { name: "asc" },
      select: CUSTOMER_SUMMARY_SELECT,
    })

    return rows.map(serializeSummary)
  },

  // ── findById ────────────────────────────────────────────────────

  async findById(id: string): Promise<CustomerDetail | null> {
    const c = await db.customer.findUnique({
      where: { id },
      select: {
        ...CUSTOMER_SUMMARY_SELECT,
        notes: true,
        birthday: true,
        preferredFlavors: true,
        allergies: true,
        marketingOptIn: true,
        addresses: {
          select: ADDRESS_SELECT,
          orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
        },
      },
    })

    if (!c) return null

    const defaultAddr = c.addresses.find((a) => a.isDefault) ?? c.addresses[0] ?? null

    return {
      id: c.id,
      name: c.name,
      email: c.email,
      phone: c.phone,
      isActive: c.isActive,
      totalOrders: c.totalOrders,
      lifetimeValue: Number(c.lifetimeValue),
      tags: c.tags as string[],
      defaultCity: defaultAddr?.city ?? null,
      createdAt: c.createdAt.toISOString(),
      updatedAt: c.updatedAt.toISOString(),
      notes: c.notes,
      birthday: c.birthday ? c.birthday.toISOString().split("T")[0] : null,
      preferredFlavors: c.preferredFlavors as string[],
      allergies: c.allergies as string[],
      marketingOptIn: c.marketingOptIn,
      addresses: c.addresses.map(serializeAddress),
    }
  },

  // ── getOrderHistory ──────────────────────────────────────────────

  async getOrderHistory(customerId: string, limit = 20): Promise<CustomerOrderSummary[]> {
    const orders = await db.order.findMany({
      where: { customerId },
      orderBy: { createdAt: "desc" },
      take: limit,
      select: {
        id: true,
        orderNumber: true,
        status: true,
        eventDate: true,
        totalAmount: true,
        createdAt: true,
        _count: { select: { items: true } },
      },
    })

    return orders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      status: o.status,
      eventDate: o.eventDate?.toISOString() ?? null,
      totalAmount: o.totalAmount ? Number(o.totalAmount) : null,
      itemCount: o._count.items,
      createdAt: o.createdAt.toISOString(),
    }))
  },

  // ── search (for combobox) ────────────────────────────────────────

  async search(q: string, limit = 20): Promise<CustomerSearchResult[]> {
    const rows = await db.customer.findMany({
      where: {
        isActive: true,
        OR: [{ name: { contains: q } }, { email: { contains: q } }, { phone: { contains: q } }],
      },
      orderBy: { name: "asc" },
      take: limit,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        addresses: {
          select: { city: true, isDefault: true },
          orderBy: { isDefault: "desc" },
          take: 1,
        },
      },
    })

    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      email: r.email,
      phone: r.phone,
      defaultCity: r.addresses[0]?.city ?? null,
    }))
  },

  // ── getAllForSearch (full list for combobox pre-load) ────────────

  async getAllForSearch(): Promise<CustomerSearchResult[]> {
    const rows = await db.customer.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        addresses: {
          select: { city: true, isDefault: true },
          orderBy: { isDefault: "desc" },
          take: 1,
        },
      },
    })

    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      email: r.email,
      phone: r.phone,
      defaultCity: r.addresses[0]?.city ?? null,
    }))
  },

  // ── create ───────────────────────────────────────────────────────

  async create(data: {
    name: string
    email?: string | null
    phone?: string | null
    notes?: string | null
    tags: string[]
    preferredFlavors: string[]
    allergies: string[]
    marketingOptIn: boolean
    birthday?: string | null
    isActive: boolean
    addresses: AddressInput[]
  }): Promise<CustomerDetail> {
    const { addresses, birthday, ...customerData } = data

    const customer = await db.$transaction(async (tx) => {
      const c = await tx.customer.create({
        data: {
          ...customerData,
          birthday: birthday ? new Date(birthday) : null,
        },
        select: { id: true },
      })

      if (addresses.length > 0) {
        await tx.customerAddress.createMany({
          data: addresses.map((addr, i) => ({
            customerId: c.id,
            label: addr.label,
            line1: addr.line1,
            line2: addr.line2 || null,
            city: addr.city,
            county: addr.county || null,
            postcode: addr.postcode,
            country: addr.country,
            isDefault: i === 0 ? true : addr.isDefault,
          })),
        })

        // Ensure exactly one default
        const allAddrs = await tx.customerAddress.findMany({
          where: { customerId: c.id },
          select: { id: true, isDefault: true },
          orderBy: { createdAt: "asc" },
        })
        const hasDefault = allAddrs.some((a) => a.isDefault)
        if (!hasDefault && allAddrs[0]) {
          await tx.customerAddress.update({
            where: { id: allAddrs[0].id },
            data: { isDefault: true },
          })
        }
      }

      return c
    })

    return (await customerRepository.findById(customer.id))!
  },

  // ── update ───────────────────────────────────────────────────────

  async update(
    id: string,
    data: {
      name?: string
      email?: string | null
      phone?: string | null
      notes?: string | null
      tags?: string[]
      preferredFlavors?: string[]
      allergies?: string[]
      marketingOptIn?: boolean
      birthday?: string | null
      isActive?: boolean
      addresses: AddressInput[]
    }
  ): Promise<CustomerDetail> {
    const { addresses, birthday, ...customerData } = data

    await db.$transaction(async (tx) => {
      await tx.customer.update({
        where: { id },
        data: {
          ...customerData,
          birthday: birthday !== undefined ? (birthday ? new Date(birthday) : null) : undefined,
        },
      })

      await syncAddresses(tx, id, addresses)
    })

    return (await customerRepository.findById(id))!
  },

  // ── deactivate / reactivate ──────────────────────────────────────

  async deactivate(id: string): Promise<void> {
    await db.customer.update({ where: { id }, data: { isActive: false } })
  },

  async reactivate(id: string): Promise<void> {
    await db.customer.update({ where: { id }, data: { isActive: true } })
  },

  // ── Address helpers ──────────────────────────────────────────────

  async addAddress(customerId: string, data: Omit<AddressInput, "id">): Promise<AddressRow> {
    // If first address, make it default
    const count = await db.customerAddress.count({ where: { customerId } })

    const addr = await db.customerAddress.create({
      data: {
        customerId,
        label: data.label,
        line1: data.line1,
        line2: data.line2 || null,
        city: data.city,
        county: data.county || null,
        postcode: data.postcode,
        country: data.country,
        isDefault: count === 0 ? true : data.isDefault,
      },
      select: ADDRESS_SELECT,
    })

    return serializeAddress(addr)
  },

  async updateAddress(addressId: string, data: Omit<AddressInput, "id">): Promise<AddressRow> {
    const addr = await db.customerAddress.update({
      where: { id: addressId },
      data: {
        label: data.label,
        line1: data.line1,
        line2: data.line2 || null,
        city: data.city,
        county: data.county || null,
        postcode: data.postcode,
        country: data.country,
        isDefault: data.isDefault,
      },
      select: ADDRESS_SELECT,
    })
    return serializeAddress(addr)
  },

  async setDefaultAddress(customerId: string, addressId: string): Promise<void> {
    await db.$transaction([
      db.customerAddress.updateMany({
        where: { customerId },
        data: { isDefault: false },
      }),
      db.customerAddress.update({
        where: { id: addressId },
        data: { isDefault: true },
      }),
    ])
  },

  async removeAddress(addressId: string): Promise<{ ok: boolean; reason?: string }> {
    const deliveryCount = await db.delivery.count({ where: { addressId } })
    if (deliveryCount > 0) {
      return {
        ok: false,
        reason: "This address has been used in deliveries and cannot be removed.",
      }
    }
    await db.customerAddress.delete({ where: { id: addressId } })
    return { ok: true }
  },

  // ── isEmailTaken ─────────────────────────────────────────────────

  async isEmailTaken(email: string, excludeId?: string): Promise<boolean> {
    const count = await db.customer.count({
      where: {
        email: { equals: email },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    })
    return count > 0
  },
}
