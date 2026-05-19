"use client"

/**
 * CustomerSearch — Combobox for selecting a customer during order creation.
 *
 * Usage:
 *   <CustomerSearch
 *     customers={allCustomers}
 *     value={customerId}
 *     onSelect={(c) => setValue("customerId", c.id)}
 *   />
 */

import { useState, useMemo } from "react"
import { Check, ChevronsUpDown, UserPlus } from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import type { CustomerSearchResult } from "@/server/repositories/customer.repository"

interface CustomerSearchProps {
  customers: CustomerSearchResult[]
  value?: string | null
  onSelect: (customer: CustomerSearchResult) => void
  placeholder?: string
  disabled?: boolean
}

export function CustomerSearch({
  customers,
  value,
  onSelect,
  placeholder = "Search customers…",
  disabled = false,
}: CustomerSearchProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")

  const selected = customers.find((c) => c.id === value) ?? null

  const filtered = useMemo(() => {
    if (!query.trim()) return customers.slice(0, 50)
    const q = query.toLowerCase()
    return customers
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.email ?? "").toLowerCase().includes(q) ||
          (c.phone ?? "").includes(q)
      )
      .slice(0, 50)
  }, [customers, query])

  function handleSelect(customer: CustomerSearchResult) {
    onSelect(customer)
    setOpen(false)
    setQuery("")
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className="w-full justify-between font-normal"
        >
          {selected ? (
            <span className="flex flex-col items-start text-left">
              <span className="font-medium">{selected.name}</span>
              {(selected.email || selected.phone) && (
                <span className="text-xs text-muted-foreground">
                  {selected.email ?? selected.phone}
                </span>
              )}
            </span>
          ) : (
            <span className="text-muted-foreground">{placeholder}</span>
          )}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 text-muted-foreground" />
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
        {/* Search input */}
        <div className="flex items-center border-b px-3">
          <Input
            placeholder="Type to filter…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-10 border-0 pl-0 shadow-none focus-visible:ring-0"
            autoFocus
          />
        </div>

        {/* Results list */}
        <div className="max-h-64 overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="py-6 text-center text-sm text-muted-foreground">
              No customers found.
            </div>
          ) : (
            filtered.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => handleSelect(c)}
                className={cn(
                  "flex w-full items-center gap-3 px-3 py-2.5 text-sm transition-colors hover:bg-accent",
                  c.id === value && "bg-accent/60"
                )}
              >
                <Check
                  className={cn(
                    "h-4 w-4 shrink-0",
                    c.id === value ? "text-primary opacity-100" : "opacity-0"
                  )}
                />
                <span className="flex min-w-0 flex-col items-start">
                  <span className="truncate font-medium">{c.name}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {[c.email, c.phone, c.defaultCity].filter(Boolean).join(" · ")}
                  </span>
                </span>
              </button>
            ))
          )}
        </div>

        {/* Footer: quick link to create new customer */}
        <div className="border-t p-2">
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start gap-2 text-muted-foreground"
            asChild
          >
            <Link href="/customers/new" target="_blank">
              <UserPlus className="h-4 w-4" />
              Add new customer
            </Link>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
