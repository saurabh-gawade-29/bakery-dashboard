/**
 * auth.ts — NextAuth v5 (Auth.js) configuration
 *
 * Architecture decisions:
 *  - Credentials-only provider (email + password with bcrypt)
 *  - JWT session strategy — no database session table needed; faster per-request
 *  - Role (ADMIN | STAFF) stored inside the JWT at sign-in and exposed on session.user
 *  - Trust host enabled for reverse-proxy / cloud deployments
 *
 * JWT lifetime: 8 hours (a typical bakery workday).
 * If a user is deactivated, they remain authenticated until token expiry.
 * For immediate revocation, switch to the database session strategy.
 */

import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import { db } from "@/server/db"
import bcrypt from "bcryptjs"
import { z } from "zod"

const JWT_MAX_AGE = 60 * 60 * 8 // 8 hours in seconds

// ─── Internal credentials shape — validated before hitting the DB ───
const CredentialsSchema = z.object({
  email: z
    .string()
    .email()
    .transform((v) => v.toLowerCase().trim()),
  password: z.string().min(1),
})

export const { handlers, signIn, signOut, auth } = NextAuth({
  // Required for deployments behind a reverse proxy (Vercel, Railway, etc.)
  trustHost: true,

  session: {
    strategy: "jwt",
    maxAge: JWT_MAX_AGE,
    updateAge: 60 * 60, // Refresh token every hour if active
  },

  pages: {
    signIn: "/login",
    error: "/login", // Auth errors → login page (error passed as query param)
  },

  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },

      async authorize(rawCredentials) {
        // Step 1: validate credential shape
        const parsed = CredentialsSchema.safeParse(rawCredentials)
        if (!parsed.success) return null

        // Step 2: fetch user — select only what's needed
        const user = await db.user.findUnique({
          where: { email: parsed.data.email },
          select: {
            id: true,
            name: true,
            email: true,
            passwordHash: true,
            role: true,
            isActive: true,
          },
        })

        // Step 3: existence and status checks
        if (!user) return null
        if (!user.passwordHash) return null // OAuth-only account
        if (!user.isActive) return null // Deactivated account

        // Step 4: constant-time password comparison
        const passwordValid = await bcrypt.compare(parsed.data.password, user.passwordHash)
        if (!passwordValid) return null

        // Step 5: record last login (non-blocking — failure must not block login)
        db.user
          .update({
            where: { id: user.id },
            data: { lastLoginAt: new Date() },
          })
          .catch(() => {
            // Silent — never block auth on a non-critical write
          })

        // Return the user object that gets encoded into the JWT
        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        }
      },
    }),
  ],

  callbacks: {
    /**
     * jwt — called when the token is created (sign-in) or refreshed.
     * Persists role and id from the User into the token payload.
     */
    jwt({ token, user }) {
      if (user) {
        // user is only present on initial sign-in
        token.id = user.id as string
        token.role = (user as any).role
      }
      return token
    },

    /**
     * session — called when session() is invoked in app code.
     * Exposes only the fields we need on session.user — keep this minimal.
     */
    session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string
        session.user.role = token.role as "ADMIN" | "STAFF"
      }
      return session
    },
  },

  // Development-only: log auth events for debugging
  ...(process.env.NODE_ENV === "development" && {
    logger: {
      error: (error) => console.error("[NextAuth]", error),
      warn: (code) => console.warn("[NextAuth]", code),
    },
  }),
})
