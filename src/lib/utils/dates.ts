import {
  format,
  formatDistanceToNow,
  isAfter,
  isBefore,
  differenceInDays,
  differenceInCalendarDays,
  startOfDay,
  endOfDay,
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear,
  subDays,
  subMonths,
} from "date-fns"

// ─── Formatters ──────────────────────────────────────────────────

/** "25 Dec 2026" */
export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "—"
  return format(new Date(date), "dd MMM yyyy")
}

/** "25 Dec 2026, 14:30" */
export function formatDateTime(date: Date | string | null | undefined): string {
  if (!date) return "—"
  return format(new Date(date), "dd MMM yyyy, HH:mm")
}

/** "2026-12-25" — safe for HTML date inputs */
export function formatDateInput(date: Date | string | null | undefined): string {
  if (!date) return ""
  return format(new Date(date), "yyyy-MM-dd")
}

/** "about 3 hours ago" / "in 2 days" */
export function formatRelative(date: Date | string | null | undefined): string {
  if (!date) return "—"
  return formatDistanceToNow(new Date(date), { addSuffix: true })
}

// ─── Status helpers ───────────────────────────────────────────────

/** True if the date has already passed (past midnight today). */
export function isOverdue(date: Date | string): boolean {
  return isBefore(endOfDay(new Date(date)), new Date())
}

/** Number of calendar days until the given date (negative = in the past). */
export function daysUntil(date: Date | string): number {
  return differenceInCalendarDays(new Date(date), startOfDay(new Date()))
}

/** True if the date is within `threshold` days from now. */
export function isDueSoon(date: Date | string, thresholdDays = 3): boolean {
  const days = daysUntil(date)
  return days >= 0 && days <= thresholdDays
}

/** True if date is in the future. */
export function isFuture(date: Date | string): boolean {
  return isAfter(new Date(date), new Date())
}

// ─── Date range presets ───────────────────────────────────────────

export type DateRange = { from: Date; to: Date }

export function getDateRange(preset: "today" | "7d" | "30d" | "mtd" | "ytd"): DateRange {
  const now = new Date()
  switch (preset) {
    case "today":
      return { from: startOfDay(now), to: endOfDay(now) }
    case "7d":
      return { from: startOfDay(subDays(now, 6)), to: endOfDay(now) }
    case "30d":
      return { from: startOfDay(subDays(now, 29)), to: endOfDay(now) }
    case "mtd":
      return { from: startOfMonth(now), to: endOfDay(now) }
    case "ytd":
      return { from: startOfYear(now), to: endOfDay(now) }
  }
}
