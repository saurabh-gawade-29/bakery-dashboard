"use client"

import { useState } from "react"
import { Menu, CakeSlice } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { ScrollArea } from "@/components/ui/scroll-area"
import { SidebarNav } from "./SidebarNav"
import type { Session } from "next-auth"

interface MobileSidebarProps {
  user: Session["user"]
}

/**
 * Mobile navigation — a hamburger button that opens a Sheet (drawer)
 * containing the same SidebarNav as the desktop sidebar.
 *
 * Rendered inside the Header on mobile (hidden on lg+).
 */
export function MobileSidebar({ user }: MobileSidebarProps) {
  const [open, setOpen] = useState(false)

  return (
    <>
      {/* Trigger button */}
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        aria-label="Open navigation menu"
        onClick={() => setOpen(true)}
      >
        <Menu className="h-5 w-5" />
      </Button>

      {/* Drawer */}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="flex w-72 flex-col bg-sidebar p-0">
          {/* Sheet header (for screen readers) */}
          <SheetHeader className="flex h-14 flex-row items-center border-b border-sidebar-border px-5">
            <SheetTitle asChild>
              <Link
                href="/overview"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 font-semibold text-sidebar-foreground"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-sidebar-primary shadow-sm">
                  <CakeSlice className="h-4 w-4 text-sidebar-primary-foreground" />
                </div>
                <span className="text-[15px] tracking-tight">Sweet Layers</span>
              </Link>
            </SheetTitle>
          </SheetHeader>

          {/* Nav */}
          <ScrollArea className="flex-1 px-3 py-4">
            <SidebarNav role={user.role} onNavigate={() => setOpen(false)} />
          </ScrollArea>

          {/* User info strip */}
          <div className="shrink-0 border-t border-sidebar-border px-5 py-4">
            <div className="flex flex-col gap-0.5">
              <p className="text-sm font-medium text-sidebar-foreground">{user.name}</p>
              <p className="text-xs text-muted-foreground">{user.email}</p>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}
