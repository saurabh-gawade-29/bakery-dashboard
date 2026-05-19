import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { requireAuth } from "@/lib/auth/session"
import { can } from "@/lib/permissions/can"

export const metadata: Metadata = { title: "Settings" }

const NAV_ITEMS = [
  { href: "/settings/profile", label: "Profile" },
  { href: "/settings/branding", label: "Branding & Invoices" },
  { href: "/settings/pricing", label: "Pricing & Financials" },
  { href: "/settings/delivery", label: "Delivery" },
  { href: "/settings/users", label: "Users" },
]

export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAuth()
  if (!can(user, "read", "settings")) redirect("/")

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Manage your bakery profile and system configuration.
        </p>
      </div>

      <div className="flex flex-col gap-6 sm:flex-row sm:gap-8">
        {/* Sidebar nav */}
        <aside className="w-full shrink-0 sm:w-48">
          <nav className="flex gap-1 sm:flex-col">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-md px-3 py-2 text-sm transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </aside>

        {/* Page content */}
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  )
}
