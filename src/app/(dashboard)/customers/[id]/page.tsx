import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ChevronLeft, Pencil, Mail, Phone, MapPin, Calendar, Star } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { requireAuth } from "@/lib/auth/session"
import { formatCurrency } from "@/lib/utils/currency"
import { formatDate } from "@/lib/utils/dates"
import { getCustomer, getCustomerOrderHistory } from "@/features/customers/queries/customer.queries"
import { CustomerOrderHistory } from "@/features/customers/components/CustomerOrderHistory"
import { CustomerActions } from "@/features/customers/components/CustomerActions"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const customer = await getCustomer(id)
  return { title: customer ? customer.name : "Customer" }
}

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function CustomerDetailPage({ params }: PageProps) {
  const { id } = await params
  const user = await requireAuth()
  const isAdmin = user.role === "ADMIN"

  const [customer, orders] = await Promise.all([getCustomer(id), getCustomerOrderHistory(id, 20)])

  if (!customer) notFound()

  const defaultAddr = customer.addresses.find((a) => a.isDefault) ?? customer.addresses[0] ?? null

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* ── Breadcrumb + title row ─────────────────────────────── */}
      <div>
        <Link
          href="/customers"
          className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          Customers
        </Link>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">{customer.name}</h1>
              {!customer.isActive && <Badge variant="secondary">Inactive</Badge>}
              {customer.marketingOptIn && (
                <Badge variant="outline" className="text-xs text-muted-foreground">
                  Marketing opt-in
                </Badge>
              )}
            </div>
            {customer.tags.length > 0 && (
              <div className="mt-1 flex flex-wrap gap-1.5">
                {customer.tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div className="flex shrink-0 gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href={`/customers/${id}/edit`}>
                <Pencil className="mr-2 h-4 w-4" />
                Edit
              </Link>
            </Button>
            <CustomerActions
              customerId={id}
              isActive={customer.isActive}
              customerName={customer.name}
              isAdmin={isAdmin}
            />
          </div>
        </div>
      </div>

      {/* ── KPI cards ─────────────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Orders</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{customer.totalOrders}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Lifetime value
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">
              {customer.lifetimeValue > 0 ? formatCurrency(customer.lifetimeValue) : "—"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Customer since
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mt-1 text-2xl text-sm font-bold leading-tight">
              {formatDate(customer.createdAt)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* ── Contact + address ──────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2">
        {/* Contact */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Contact</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {customer.email && (
              <div className="flex items-center gap-2 text-sm">
                <Mail className="h-4 w-4 shrink-0 text-muted-foreground" />
                <a href={`mailto:${customer.email}`} className="truncate hover:underline">
                  {customer.email}
                </a>
              </div>
            )}
            {customer.phone && (
              <div className="flex items-center gap-2 text-sm">
                <Phone className="h-4 w-4 shrink-0 text-muted-foreground" />
                <a href={`tel:${customer.phone}`} className="hover:underline">
                  {customer.phone}
                </a>
              </div>
            )}
            {customer.birthday && (
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span>Birthday: {formatDate(new Date(customer.birthday + "T00:00:00"))}</span>
              </div>
            )}
            {!customer.email && !customer.phone && !customer.birthday && (
              <p className="text-sm text-muted-foreground">No contact details</p>
            )}
          </CardContent>
        </Card>

        {/* Default address */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <MapPin className="h-4 w-4" />
              Default address
              {customer.addresses.length > 1 && (
                <Link
                  href={`/customers/${id}/edit`}
                  className="ml-auto text-xs font-normal text-muted-foreground hover:text-foreground"
                >
                  {customer.addresses.length} addresses →
                </Link>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {defaultAddr ? (
              <address className="text-sm not-italic leading-relaxed text-muted-foreground">
                {defaultAddr.line1}
                {defaultAddr.line2 && <br />}
                {defaultAddr.line2}
                <br />
                {defaultAddr.city}
                {defaultAddr.county && `, ${defaultAddr.county}`}
                <br />
                {defaultAddr.postcode}
                <br />
                {defaultAddr.country}
              </address>
            ) : (
              <p className="text-sm text-muted-foreground">No address on file</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── All addresses ─────────────────────────────────────────── */}
      {customer.addresses.length > 1 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">All addresses</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {customer.addresses.map((addr) => (
              <div key={addr.id} className="rounded-lg border p-3 text-sm">
                <div className="mb-1 flex items-center gap-2">
                  <span className="font-medium">{addr.label}</span>
                  {addr.isDefault && (
                    <Badge variant="secondary" className="gap-1 py-0 text-xs">
                      <Star className="h-2.5 w-2.5 fill-current" /> Default
                    </Badge>
                  )}
                </div>
                <address className="not-italic leading-relaxed text-muted-foreground">
                  {addr.line1}
                  {addr.line2 && `, ${addr.line2}`}
                  <br />
                  {addr.city}
                  {addr.county && `, ${addr.county}`}
                  <br />
                  {addr.postcode} · {addr.country}
                </address>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* ── Preferences ───────────────────────────────────────────── */}
      {(customer.preferredFlavors.length > 0 ||
        customer.allergies.length > 0 ||
        customer.notes) && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Preferences &amp; notes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {customer.preferredFlavors.length > 0 && (
              <div>
                <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                  Preferred flavours
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {customer.preferredFlavors.map((f) => (
                    <Badge key={f} variant="secondary" className="text-xs">
                      {f}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {customer.allergies.length > 0 && (
              <div>
                <p className="mb-1.5 text-xs font-medium text-muted-foreground">Allergens</p>
                <div className="flex flex-wrap gap-1.5">
                  {customer.allergies.map((a) => (
                    <Badge
                      key={a}
                      variant="outline"
                      className="border-amber-300 bg-amber-50 text-xs text-amber-700 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-400"
                    >
                      {a}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {customer.notes && (
              <>
                {(customer.preferredFlavors.length > 0 || customer.allergies.length > 0) && (
                  <Separator />
                )}
                <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                  {customer.notes}
                </p>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* ── Order history ─────────────────────────────────────────── */}
      <CustomerOrderHistory orders={orders} customerId={id} />

      {/* ── Meta ─────────────────────────────────────────────────── */}
      <Card>
        <CardContent className="py-3">
          <div className="flex flex-col gap-1 text-xs text-muted-foreground sm:flex-row sm:gap-6">
            <span>Created {formatDate(new Date(customer.createdAt))}</span>
            <Separator orientation="vertical" className="hidden h-4 sm:block" />
            <span>Updated {formatDate(new Date(customer.updatedAt))}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
