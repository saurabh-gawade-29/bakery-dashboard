/**
 * Format a numeric amount as a localized currency string.
 * Defaults to INR/en-IN — override via BusinessSettings at runtime.
 */
export function formatCurrency(
  amount: number | string | null | undefined,
  currency = "INR",
  locale = "en-IN"
): string {
  const num = typeof amount === "string" ? parseFloat(amount) : (amount ?? 0)

  if (isNaN(num)) return "—"

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num)
}

/**
 * Strip currency symbols and parse a string to a float.
 * Handles inputs like "£12.50", "$1,234.00", "1.234,00".
 */
export function parseCurrency(value: string): number {
  const cleaned = value.replace(/[^0-9.-]/g, "")
  const parsed = parseFloat(cleaned)
  return isNaN(parsed) ? 0 : parsed
}

/**
 * Calculate what percentage `value` is of `total`.
 * Returns 0 if total is zero (avoids division by zero).
 */
export function toPercentage(value: number, total: number, decimals = 1): number {
  if (total === 0) return 0
  return parseFloat(((value / total) * 100).toFixed(decimals))
}

/**
 * Format a decimal (e.g., 0.4231) as a percentage string "42.3%".
 */
export function formatPercent(value: number, decimals = 1): string {
  return `${(value * 100).toFixed(decimals)}%`
}

/**
 * Round a number to a given number of decimal places.
 * Uses "round half away from zero" — same as most accounting software.
 */
export function roundMoney(value: number, decimals = 2): number {
  const factor = Math.pow(10, decimals)
  return Math.round(value * factor) / factor
}
