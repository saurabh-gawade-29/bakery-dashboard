"use client"

import { usePathname } from "next/navigation"
import { navGroups } from "@/lib/constants/nav"
import { ThemeToggle } from "./ThemeToggle"
import { MobileSidebar } from "./MobileSidebar"
import { UserMenu } from "./UserMenu"
import { Separator } from "@/components/ui/separator"
import type { Session } from "next-auth"

interface HeaderProps {
  user: Session["user"]
}

/**
 * Derive a human-readable page title from the current pathname.
 * Falls back to a capitalized segment if no nav item matches.
 */
function usePageTitle(): string {
  const pathname = usePathname()

  for (const group of navGroups) {
    for (const item of group.items) {
      if (pathname === item.href || pathname.startsWith(`${item.href}/`)) {
        return item.title
      }
    }
  }

  // Fallback: capitalize the last segment of the URL
  const segment = pathname.split("/").filter(Boolean).pop() ?? "Dashboard"
  return segment.charAt(0).toUpperCase() + segment.slice(1).replace(/-/g, " ")
}

/**
 * Sticky top header bar for the dashboard shell.
 *
 * Contains:
 *  - Mobile sidebar trigger (hamburger — hidden on lg+)
 *  - Page title (derived from current route)
 *  - Theme toggle
 *  - User menu (avatar dropdown — desktop only; mobile shows user in sheet)
 */
export function Header({ user }: HeaderProps) {
  const title = usePageTitle()

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60 md:px-6">
      {/* Mobile nav trigger */}
      <MobileSidebar user={user} />

      {/* Page title */}
      <div className="flex flex-1 items-center gap-2">
        <h1 className="text-sm font-semibold text-foreground md:text-base">{title}</h1>
      </div>

      {/* Right-side actions */}
      <div className="flex items-center gap-1">
        <ThemeToggle />

        {/* Desktop user menu — on mobile the user is accessible via the sheet */}
        <div className="hidden lg:block">
          <Separator orientation="vertical" className="mx-1 h-5" />
        </div>
        <div className="hidden lg:block">
          <UserMenu user={user} />
        </div>
      </div>
    </header>
  )
}
