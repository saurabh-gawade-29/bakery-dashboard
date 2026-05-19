"use client"

import { useRouter, usePathname, useSearchParams } from "next/navigation"
import { useCallback } from "react"
import { Button } from "@/components/ui/button"

const PRESETS = [
  { label: "30 days", value: "30d" },
  { label: "90 days", value: "90d" },
  { label: "6 months", value: "6m" },
  { label: "1 year", value: "1y" },
  { label: "Year to date", value: "ytd" },
]

interface DateRangeFilterProps {
  activePreset: string
}

export function DateRangeFilter({ activePreset }: DateRangeFilterProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const setPreset = useCallback(
    (preset: string) => {
      const params = new URLSearchParams(searchParams.toString())
      params.set("preset", preset)
      router.push(`${pathname}?${params.toString()}`)
    },
    [router, pathname, searchParams]
  )

  return (
    <div className="flex flex-wrap gap-1">
      {PRESETS.map((p) => (
        <Button
          key={p.value}
          size="sm"
          variant={activePreset === p.value ? "default" : "outline"}
          className="h-7 text-xs"
          onClick={() => setPreset(p.value)}
        >
          {p.label}
        </Button>
      ))}
    </div>
  )
}
