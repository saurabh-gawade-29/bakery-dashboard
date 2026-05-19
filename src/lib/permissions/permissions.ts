import type { Role } from "@prisma/client"

// All actions a user can perform in the system
export type Action = "create" | "read" | "update" | "delete" | "export" | "void" | "send"

// All resources (business domains) that permissions apply to
export type Resource =
  | "inventory"
  | "recipes"
  | "products"
  | "customers"
  | "orders"
  | "deliveries"
  | "invoices"
  | "payments"
  | "expenses"
  | "analytics"
  | "settings"
  | "users"
  | "pricing"

/**
 * The central permission matrix.
 * Defines exactly which actions each role may perform on each resource.
 *
 * Rule: Be explicit. If an action is not listed here, it is denied.
 */
const PERMISSIONS: Record<Role, Partial<Record<Resource, Action[]>>> = {
  ADMIN: {
    inventory: ["create", "read", "update", "delete", "export"],
    recipes: ["create", "read", "update", "delete"],
    products: ["create", "read", "update", "delete"],
    customers: ["create", "read", "update", "delete", "export"],
    orders: ["create", "read", "update", "delete", "export"],
    deliveries: ["create", "read", "update", "delete"],
    invoices: ["create", "read", "update", "void", "send", "export"],
    payments: ["create", "read", "delete"],
    expenses: ["create", "read", "update", "delete", "export"],
    analytics: ["read", "export"],
    settings: ["read", "update"],
    users: ["create", "read", "update", "delete"],
    pricing: ["read", "update"],
  },

  STAFF: {
    inventory: ["read", "update"], // can adjust stock; cannot add/delete ingredients
    recipes: ["read"],
    products: ["read"],
    customers: ["create", "read", "update"], // cannot delete customers
    orders: ["create", "read", "update"], // cannot cancel/delete orders
    deliveries: ["read", "update"], // can update delivery status on their own deliveries
    invoices: ["read"], // view-only; cannot create/void
    payments: [],
    expenses: [],
    analytics: [],
    settings: [],
    users: [],
    pricing: [], // costs and margins hidden from staff
  },
}

export { PERMISSIONS }
