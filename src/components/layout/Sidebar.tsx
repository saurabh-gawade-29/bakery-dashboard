import { CakeSlice } from "lucide-react"
import Link from "next/link"
import { SidebarNav } from "./SidebarNav"
import { UserMenu } from "./UserMenu"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import type { Session } from "next-auth"

interface SidebarProps {
  user: Session["user"]
}

/**
 * Desktop sidebar — hidden on mobile, visible from lg breakpoint.
 * Fixed height, does not scroll with the page content.
 *
 * Structure:
 *   ┌──────────────────┐
 *   │ Logo / Brand     │
 *   ├──────────────────┤
 *   │ Nav items        │ ← scrollable if list grows
 *   │ (flex-1)         │
 *   ├──────────────────┤
 *   │ User menu        │
 *   └──────────────────┘
 */
export function Sidebar({ user }: SidebarProps) {
  return (
    <aside className="hidden h-screen w-64 flex-col border-r bg-sidebar lg:flex">
      {/* ── Brand ───────────────────────────────────────────────── */}
      <div className="flex h-14 shrink-0 items-center gap-2.5 border-b border-sidebar-border px-5">
        <Link
          href="/overview"
          className="flex items-center gap-2.5 font-semibold text-sidebar-foreground transition-opacity hover:opacity-80"
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-sidebar-primary shadow-sm">
            <CakeSlice className="h-4 w-4 text-sidebar-primary-foreground" />
          </div>
          <span className="text-[15px] tracking-tight">Sweet Layers</span>
        </Link>
      </div>

      {/* ── Navigation (scrollable) ─────────────────────────────── */}
      <ScrollArea className="flex-1 px-3 py-4">
        <SidebarNav role={user.role} />
      </ScrollArea>

      {/* ── User menu ───────────────────────────────────────────── */}
      <div className="shrink-0 border-t border-sidebar-border p-2">
        <UserMenu user={user} />
      </div>
    </aside>
  )
}
