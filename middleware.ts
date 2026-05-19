/**
 * middleware.ts — Edge-runtime route protection
 *
 * Runs on every request before the page renders.
 * Responsibilities:
 *  1. Allow static assets and NextAuth API routes unconditionally
 *  2. Redirect unauthenticated requests to /login (with callbackUrl)
 *  3. Redirect authenticated users away from auth pages
 *  4. Block STAFF users from admin-only routes
 *  5. Add security headers to every response
 *
 * No database calls are made here — checks are JWT-only for edge performance.
 */

import { auth } from "@/auth"
import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

// ─── Route classification ────────────────────────────────────────

/** Accessible without authentication. */
const PUBLIC_ROUTES = ["/login", "/forgot-password", "/reset-password"]

/** Only ADMIN role may access these prefixes. */
const ADMIN_ONLY_PREFIXES = ["/settings/users", "/analytics", "/expenses"]

/** Validates that a redirect URL is safe (relative, no protocol hijack). */
function isSafeCallbackUrl(url: string): boolean {
  return (
    typeof url === "string" && url.startsWith("/") && !url.startsWith("//") && !url.includes(":")
  )
}

// ─── Security headers applied to every response ─────────────────

function applySecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set("X-Frame-Options", "DENY")
  response.headers.set("X-Content-Type-Options", "nosniff")
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin")
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(self)")
  if (process.env.NODE_ENV === "production") {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=63072000; includeSubDomains; preload"
    )
  }
  return response
}

// ─── Main middleware handler ─────────────────────────────────────

export default auth((req: NextRequest & { auth: any }) => {
  const { nextUrl } = req
  const session = req.auth
  const isAuthenticated = !!session?.user

  // ── 1. Always pass through NextAuth's own API routes ──────────
  if (nextUrl.pathname.startsWith("/api/auth")) {
    return applySecurityHeaders(NextResponse.next())
  }

  // ── 2. Classify the current route ────────────────────────────
  const isPublicRoute = PUBLIC_ROUTES.some((route) => nextUrl.pathname.startsWith(route))

  // ── 3. Authenticated user visiting auth page → dashboard ─────
  if (isPublicRoute && isAuthenticated) {
    return applySecurityHeaders(NextResponse.redirect(new URL("/overview", req.url)))
  }

  // ── 4. Unauthenticated user visiting protected page → login ──
  if (!isPublicRoute && !isAuthenticated) {
    const loginUrl = new URL("/login", req.url)
    // Only append callbackUrl for non-root paths to avoid redirect loops
    if (nextUrl.pathname !== "/" && isSafeCallbackUrl(nextUrl.pathname)) {
      loginUrl.searchParams.set("callbackUrl", nextUrl.pathname)
    }
    return applySecurityHeaders(NextResponse.redirect(loginUrl))
  }

  // ── 5. STAFF user visiting admin-only route → overview ───────
  if (isAuthenticated && session.user.role === "STAFF") {
    const isAdminRoute = ADMIN_ONLY_PREFIXES.some((prefix) => nextUrl.pathname.startsWith(prefix))
    if (isAdminRoute) {
      return applySecurityHeaders(NextResponse.redirect(new URL("/overview", req.url)))
    }
  }

  // ── 6. All checks passed — proceed ───────────────────────────
  return applySecurityHeaders(NextResponse.next())
})

export const config = {
  /**
   * Run middleware on every route EXCEPT:
   *  - Next.js static files (_next/static, _next/image)
   *  - favicon.ico and other root static files
   */
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|woff2?)$).*)",
  ],
}
