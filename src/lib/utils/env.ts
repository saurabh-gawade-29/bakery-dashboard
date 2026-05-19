/**
 * env.ts — Validated environment variable access.
 *
 * Provides typed, validated access to environment variables with clear
 * error messages when required vars are missing at startup.
 *
 * Usage:
 *   import { env } from "@/lib/utils/env"
 *   const url = env.DATABASE_URL  // throws if missing
 */

function requireEnv(key: string): string {
  const value = process.env[key]
  if (!value) {
    throw new Error(
      `[env] Missing required environment variable: ${key}\n` +
        `Make sure it is set in your .env file or deployment environment.`
    )
  }
  return value
}

function optionalEnv(key: string, defaultValue = ""): string {
  return process.env[key] ?? defaultValue
}

/**
 * Validated server-side environment variables.
 * Import this instead of accessing process.env directly in server code.
 *
 * NOTE: This file is server-only. Never import it in client components.
 */
export const env = {
  // ─── Required ────────────────────────────────────────────────────
  get DATABASE_URL() {
    return requireEnv("DATABASE_URL")
  },
  get AUTH_SECRET() {
    return requireEnv("AUTH_SECRET")
  },
  get AUTH_URL() {
    return requireEnv("AUTH_URL")
  },

  // ─── Optional ────────────────────────────────────────────────────
  get RESEND_API_KEY() {
    return optionalEnv("RESEND_API_KEY")
  },
  get GOOGLE_MAPS_API_KEY() {
    return optionalEnv("GOOGLE_MAPS_API_KEY")
  },
  get SENTRY_DSN() {
    return optionalEnv("SENTRY_DSN")
  },

  // ─── Derived ─────────────────────────────────────────────────────
  get isProduction() {
    return process.env.NODE_ENV === "production"
  },
  get isDevelopment() {
    return process.env.NODE_ENV === "development"
  },
} as const
