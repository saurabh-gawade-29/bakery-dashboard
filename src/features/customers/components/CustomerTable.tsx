"use client"

import { useState, useMemo } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { MoreHorizontal, Pencil, Eye, ArrowUpDown, UserX, UserCheck, Users } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ConfirmDialog } from "@/components/shared/ConfirmDialog"
import { formatCurrency } from "@/lib/utils/currency"
import { formatRelative } from "@/lib/utils/dates"
import {
  deactivateCustomerAction,
  reactivateCustomerAction,
} from "@/features/customers/actions/customer.actions"
import type { CustomerSummary } from "@/server/repositories/customer.repository"

interface CustomerTableProps {
  customers: CustomerSummary[]
  isAdmin: boolean
}

type SortField = "name" | "totalOrders" | "lifetimeValue" | "updatedAt"
type SortDir = "asc" | "desc"

export function CustomerTable({ customers, isAdmin }: CustomerTableProps) {
  const router = useRouter()

  const [search, setSearch] = useState("")
  const [showInactive, setShowInactive] = useState(false)
  const [sortField, setSortField] = useState<SortField>("name")
  const [sortDir, setSortDir] = useState<SortDir>("asc")
  const [deactivateTarget, setDeactivateTarget] = useState<CustomerSummary | null>(null)
  const [isDeactivating, setIsDeactivating] = useState(false)

  const inactiveCount = customers.filter((c) => !c.isActive).length

  // ── Filter + sort ──────────────────────────────────────────────

  const filtered = useMemo(() => {
    let rows = customers

    if (!showInactive) rows = rows.filter((c) => c.isActive)

    if (search.trim()) {
      const q = search.toLowerCase()
      rows = rows.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.email ?? "").toLowerCase().includes(q) ||
          (c.phone ?? "").includes(q) ||
          (c.defaultCity ?? "").toLowerCase().includes(q) ||
          c.tags.some((t) => t.toLowerCase().includes(q))
      )
    }

    return [...rows].sort((a, b) => {
      let cmp = 0
      switch (sortField) {
        case "name":
          cmp = a.name.localeCompare(b.name)
          break
        case "totalOrders":
          cmp = a.totalOrders - b.totalOrders
          break
        case "lifetimeValue":
          cmp = a.lifetimeValue - b.lifetimeValue
          break
        case "updatedAt":
          cmp = a.updatedAt.localeCompare(b.updatedAt)
          break
      }
      return sortDir === "asc" ? cmp : -cmp
    })
  }, [customers, search, showInactive, sortField, sortDir])

  function toggleSort(field: SortField) {
    if (sortField === field) setSortDir((d) => (d === "asc" ? "desc" : "asc"))
    else {
      setSortField(field)
      setSortDir("asc")
    }
  }

  async function handleDeactivate() {
    if (!deactivateTarget) return
    setIsDeactivating(true)
    try {
      const result = await deactivateCustomerAction(deactivateTarget.id)
      if (result.success) {
        toast.success("Customer deactivated")
        router.refresh()
      } else {
        toast.error(result.error)
      }
    } finally {
      setIsDeactivating(false)
      setDeactivateTarget(null)
    }
  }

  async function handleReactivate(id: string) {
    const result = await reactivateCustomerAction(id)
    if (result.success) {
      toast.success("Customer reactivated")
      router.refresh()
    } else {
      toast.error(result.error)
    }
  }

  function SortBtn({ field, children }: { field: SortField; children: React.ReactNode }) {
    return (
      <button
        type="button"
        className="flex items-center gap-1 hover:text-foreground"
        onClick={() => toggleSort(field)}
      >
        {children} <ArrowUpDown className="h-3 w-3" />
      </button>
    )
  }

  return (
    <div className="space-y-4">
      {/* ── Toolbar ──────────────────────────────────────────── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Input
          placeholder="Search by name, email, phone, city…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />
        <div className="flex items-center gap-2">
          {inactiveCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowInactive((s) => !s)}
              className="text-xs"
            >
              {showInactive ? "Hide inactive" : `Show inactive (${inactiveCount})`}
            </Button>
          )}
          <p className="text-sm text-muted-foreground">{filtered.length} customers</p>
        </div>
      </div>

      {/* ── Table ────────────────────────────────────────────── */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-6">
                <SortBtn field="name">Name</SortBtn>
              </TableHead>
              <TableHead className="hidden sm:table-cell">Contact</TableHead>
              <TableHead className="hidden md:table-cell">Location</TableHead>
              <TableHead className="text-right">
                <SortBtn field="totalOrders">Orders</SortBtn>
              </TableHead>
              <TableHead className="hidden text-right lg:table-cell">
                <SortBtn field="lifetimeValue">Lifetime value</SortBtn>
              </TableHead>
              <TableHead className="hidden text-xs lg:table-cell">
                <SortBtn field="updatedAt">Updated</SortBtn>
              </TableHead>
              <TableHead className="pr-6 text-right">Status</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="h-48">
                  <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                    <Users className="h-10 w-10 opacity-30" />
                    <p className="text-sm">
                      {search
                        ? "No customers match your search."
                        : "No customers yet. Add your first customer to get started."}
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((c) => (
                <TableRow key={c.id} className={!c.isActive ? "opacity-60" : ""}>
                  {/* Name + tags */}
                  <TableCell className="pl-6">
                    <Link href={`/customers/${c.id}`} className="font-medium hover:underline">
                      {c.name}
                    </Link>
                    {c.tags.length > 0 && (
                      <div className="mt-0.5 flex flex-wrap gap-1">
                        {c.tags.slice(0, 3).map((tag) => (
                          <Badge key={tag} variant="secondary" className="px-1.5 py-0 text-xs">
                            {tag}
                          </Badge>
                        ))}
                        {c.tags.length > 3 && (
                          <span className="text-xs text-muted-foreground">
                            +{c.tags.length - 3}
                          </span>
                        )}
                      </div>
                    )}
                  </TableCell>

                  {/* Contact */}
                  <TableCell className="hidden text-sm text-muted-foreground sm:table-cell">
                    {c.email && <p className="max-w-[180px] truncate">{c.email}</p>}
                    {c.phone && <p className="text-xs">{c.phone}</p>}
                  </TableCell>

                  {/* Location */}
                  <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                    {c.defaultCity ?? "—"}
                  </TableCell>

                  {/* Orders */}
                  <TableCell className="text-right text-sm">{c.totalOrders}</TableCell>

                  {/* Lifetime value */}
                  <TableCell className="hidden text-right text-sm font-medium lg:table-cell">
                    {c.lifetimeValue > 0 ? formatCurrency(c.lifetimeValue) : "—"}
                  </TableCell>

                  {/* Updated */}
                  <TableCell className="hidden text-xs text-muted-foreground lg:table-cell">
                    {formatRelative(c.updatedAt)}
                  </TableCell>

                  {/* Status */}
                  <TableCell className="pr-6 text-right">
                    {c.isActive ? (
                      <Badge className="border-0 bg-emerald-100 text-xs text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                        Active
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="text-xs">
                        Inactive
                      </Badge>
                    )}
                  </TableCell>

                  {/* Actions */}
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreHorizontal className="h-4 w-4" />
                          <span className="sr-only">Actions</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                          <Link href={`/customers/${c.id}`}>
                            <Eye className="mr-2 h-4 w-4" /> View profile
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link href={`/customers/${c.id}/edit`}>
                            <Pencil className="mr-2 h-4 w-4" /> Edit
                          </Link>
                        </DropdownMenuItem>
                        {isAdmin && (
                          <>
                            <DropdownMenuSeparator />
                            {c.isActive ? (
                              <DropdownMenuItem
                                className="text-destructive focus:text-destructive"
                                onClick={() => setDeactivateTarget(c)}
                              >
                                <UserX className="mr-2 h-4 w-4" /> Deactivate
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem onClick={() => handleReactivate(c.id)}>
                                <UserCheck className="mr-2 h-4 w-4" /> Reactivate
                              </DropdownMenuItem>
                            )}
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Deactivate confirmation */}
      <ConfirmDialog
        open={deactivateTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeactivateTarget(null)
        }}
        title="Deactivate customer?"
        description={`"${deactivateTarget?.name}" will be hidden from order creation. Their data and order history are preserved.`}
        confirmLabel="Deactivate"
        onConfirm={handleDeactivate}
        isLoading={isDeactivating}
      />
    </div>
  )
}
