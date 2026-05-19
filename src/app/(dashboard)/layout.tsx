import { requireAuth } from "@/lib/auth/session"
import { Sidebar } from "@/components/layout/Sidebar"
import { Header } from "@/components/layout/Header"
import { MobileSidebar } from "@/components/layout/MobileSidebar"

/**
 * Dashboard shell layout — wraps all protected pages.
 *
 * Structure:
 *   ┌──────────┬───────────────────────────────┐
 *   │          │  Header (sticky)              │
 *   │ Sidebar  ├───────────────────────────────┤
 *   │ (desktop)│  <page content> (scrollable)  │
 *   │          │                               │
 *   └──────────┴───────────────────────────────┘
 *
 * On mobile: sidebar is hidden; Header renders a sheet trigger instead.
 */
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  // Auth check — redirects to /login if no session
  const user = await requireAuth()

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* ── Desktop sidebar (lg+) ─────────────────────────────── */}
      <Sidebar user={user} />

      {/* ── Main area ─────────────────────────────────────────── */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Sticky top header — includes mobile nav trigger */}
        <Header user={user} />

        {/* Scrollable page content */}
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-screen-2xl p-4 md:p-6 lg:p-8">{children}</div>
        </main>
      </div>
    </div>
  )
}
