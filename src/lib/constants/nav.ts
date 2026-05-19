import {
  LayoutDashboard,
  Package,
  BookOpen,
  CakeSlice,
  Users,
  ClipboardList,
  Truck,
  FileText,
  Receipt,
  BarChart3,
  Settings,
  type LucideIcon,
} from "lucide-react"
import type { Role } from "@prisma/client"

export type NavItem = {
  title: string
  href: string
  icon: LucideIcon
  /** If defined, only users with one of these roles can see this item. */
  roles?: Role[]
}

export type NavGroup = {
  /** Section label shown above the group (optional for the first group). */
  title?: string
  items: NavItem[]
}

/**
 * Main sidebar navigation configuration.
 * Items without `roles` are visible to all authenticated users.
 */
export const navGroups: NavGroup[] = [
  {
    items: [
      {
        title: "Overview",
        href: "/overview",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    title: "Production",
    items: [
      {
        title: "Inventory",
        href: "/inventory",
        icon: Package,
      },
      {
        title: "Recipes",
        href: "/recipes",
        icon: BookOpen,
      },
      {
        title: "Products",
        href: "/products",
        icon: CakeSlice,
      },
    ],
  },
  {
    title: "Sales",
    items: [
      {
        title: "Customers",
        href: "/customers",
        icon: Users,
      },
      {
        title: "Orders",
        href: "/orders",
        icon: ClipboardList,
      },
      {
        title: "Deliveries",
        href: "/deliveries",
        icon: Truck,
      },
      {
        title: "Invoices",
        href: "/invoices",
        icon: FileText,
      },
    ],
  },
  {
    title: "Finance",
    items: [
      {
        title: "Expenses",
        href: "/expenses",
        icon: Receipt,
        roles: ["ADMIN"],
      },
      {
        title: "Analytics",
        href: "/analytics",
        icon: BarChart3,
        roles: ["ADMIN"],
      },
    ],
  },
  {
    title: "System",
    items: [
      {
        title: "Settings",
        href: "/settings",
        icon: Settings,
        roles: ["ADMIN"],
      },
    ],
  },
]
