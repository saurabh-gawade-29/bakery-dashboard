import { handlers } from "@/auth"

/**
 * NextAuth.js v5 route handler.
 * Handles all /api/auth/* requests (sign-in, sign-out, session, csrf, etc.)
 */
export const { GET, POST } = handlers
