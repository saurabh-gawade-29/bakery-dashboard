/**
 * order.queries.ts — Server-side data fetching for the orders module.
 * Run inside React Server Components. NOT server actions.
 */

import { orderRepository } from "@/server/repositories/order.repository"
import type {
  OrderSummary,
  OrderDetail,
  StaffOption,
  ProductVariantOption,
} from "@/server/repositories/order.repository"
import type { OrderStatus } from "@prisma/client"

export type { OrderSummary, OrderDetail, StaffOption, ProductVariantOption }

export async function getOrders(opts?: {
  search?: string
  status?: OrderStatus
}): Promise<OrderSummary[]> {
  return orderRepository.findMany(opts)
}

export async function getOrder(id: string): Promise<OrderDetail | null> {
  return orderRepository.findById(id)
}

export async function getStaffOptions(): Promise<StaffOption[]> {
  return orderRepository.getStaffOptions()
}

export async function getProductVariantOptions(): Promise<ProductVariantOption[]> {
  return orderRepository.getProductVariantOptions()
}
