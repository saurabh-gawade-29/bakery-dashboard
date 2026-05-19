/**
 * customer.queries.ts — Server-side data fetching for the customer module
 *
 * All functions run inside React Server Components. NOT server actions.
 */

import { customerRepository } from "@/server/repositories/customer.repository"
import type {
  CustomerSummary,
  CustomerDetail,
  CustomerOrderSummary,
  CustomerSearchResult,
} from "@/server/repositories/customer.repository"

export type { CustomerSummary, CustomerDetail, CustomerOrderSummary, CustomerSearchResult }

export async function getCustomers(opts?: {
  search?: string
  includeInactive?: boolean
}): Promise<CustomerSummary[]> {
  return customerRepository.findMany(opts)
}

export async function getCustomer(id: string): Promise<CustomerDetail | null> {
  return customerRepository.findById(id)
}

export async function getCustomerOrderHistory(
  customerId: string,
  limit?: number
): Promise<CustomerOrderSummary[]> {
  return customerRepository.getOrderHistory(customerId, limit)
}

/** Pre-loads all active customers for the order creation combobox. */
export async function getCustomersForSearch(): Promise<CustomerSearchResult[]> {
  return customerRepository.getAllForSearch()
}
