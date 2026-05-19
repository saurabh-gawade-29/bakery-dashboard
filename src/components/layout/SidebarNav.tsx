"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { navGroups } from "@/lib/constants/nav"
import type { Role } from "@prisma/client"

interface SidebarNavProps {
  role: Role
  /** Called when a nav item is clicked — used by MobileSidebar to close the sheet */
  onNavigate?: () => void
}

/**
 * The navigation item list rendered inside both the desktop Sidebar
 * and the mobile MobileSidebar sheet.
 *
 * Uses usePathname to highlight the active route.
 * Filters items by the user's role.
 */
export function SidebarNav({ role, onNavigate }: SidebarNavProps) {
  const pathname = usePathname()

  return (
    <nav className="flex flex-col gap-6">
      {navGroups.map((group) => {
        // Filter items the current role cannot see
        const visibleItems = group.items.filter((item) => !item.roles || item.roles.includes(role))
        if (visibleItems.length === 0) return null

        return (
          <div key={group.title ?? "__root__"}>
            {group.title && (
              <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70">
                {group.title}
              </p>
            )}
            <div className="flex flex-col gap-0.5">
              {visibleItems.map((item) => {
                // Active: exact match for overview, prefix match for everything else
                const isActive =
                  pathname === item.href ||
                  (item.href !== "/overview" && pathname.startsWith(`${item.href}/`))

                const Icon = item.icon

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    className={cn(
                      "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                        : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0 transition-colors",
                        isActive
                          ? "text-sidebar-primary-foreground"
                          : "text-sidebar-foreground/50 group-hover:text-sidebar-accent-foreground"
                      )}
                    />
                    {item.title}
                  </Link>
                )
              })}
            </div>
          </div>
        )
      })}
    </nav>
  )
}
