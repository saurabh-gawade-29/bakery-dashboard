"use server"

/**
 * auth.actions.ts — Server actions for authentication flows
 *
 * login         → validates credentials, calls signIn, redirects to dashboard
 * forgotPassword → generates reset token, sends email
 * resetPassword  → validates token, updates password
 * changePassword → authenticated user changes their own password
 */

import { signIn, signOut } from "@/auth"
import { AuthError } from "next-auth"
import { db } from "@/server/db"
import bcrypt from "bcryptjs"
import { revalidatePath } from "next/cache"
import type { ActionResult } from "@/types/api.types"
import {
  LoginSchema,
  ForgotPasswordSchema,
  ResetPasswordSchema,
  ChangePasswordSchema,
  type LoginInput,
  type ForgotPasswordInput,
  type ResetPasswordInput,
  type ChangePasswordInput,
} from "../schemas/auth.schema"
import { assertAuth } from "@/lib/auth/session"

const BCRYPT_ROUNDS = 12
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000 // 1 hour

// ─────────────────────────────────────────────────────────────────
// LOGIN
// ─────────────────────────────────────────────────────────────────

/**
 * Sign in with email and password.
 *
 * On success: NextAuth throws NEXT_REDIRECT → Next.js navigates to callbackUrl.
 * On failure: returns ActionResult with error message.
 *
 * The caller MUST re-throw any error that is not an AuthError
 * (NEXT_REDIRECT must propagate for navigation to work).
 */
export async function loginAction(
  data: LoginInput,
  callbackUrl = "/overview"
): Promise<ActionResult> {
  // Validate input shape (belt-and-suspenders — form also validates)
  const parsed = LoginSchema.safeParse(data)
  if (!parsed.success) {
    return {
      success: false,
      error: "Invalid input",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    }
  }

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      // redirectTo triggers NEXT_REDIRECT — must be re-thrown in catch
      redirectTo: callbackUrl,
    })
  } catch (error) {
    // AuthError = wrong credentials, account disabled, etc.
    if (error instanceof AuthError) {
      switch (error.type) {
        case "CredentialsSignin":
          return {
            success: false,
            error: "Invalid email or password. Please try again.",
          }
        case "CallbackRouteError":
          return {
            success: false,
            error: "Authentication failed. Please try again.",
          }
        default:
          return {
            success: false,
            error: "An error occurred during sign in. Please try again.",
          }
      }
    }

    // NEXT_REDIRECT and unexpected errors must be re-thrown.
    // Next.js catches NEXT_REDIRECT and performs the navigation.
    throw error
  }

  // Unreachable — signIn always throws NEXT_REDIRECT on success
  return { success: true, data: undefined }
}

// ─────────────────────────────────────────────────────────────────
// SIGN OUT
// ─────────────────────────────────────────────────────────────────

export async function logoutAction(): Promise<void> {
  await signOut({ redirectTo: "/login" })
}

// ─────────────────────────────────────────────────────────────────
// FORGOT PASSWORD
// ─────────────────────────────────────────────────────────────────

/**
 * Initiates the password reset flow.
 * Always returns success — never confirm whether an email exists
 * (prevents user enumeration attacks).
 */
export async function forgotPasswordAction(
  data: ForgotPasswordInput
): Promise<ActionResult<{ sent: boolean }>> {
  const parsed = ForgotPasswordSchema.safeParse(data)
  if (!parsed.success) {
    return {
      success: false,
      error: "Please enter a valid email address",
    }
  }

  // Look up user — do NOT reveal whether the email exists in error messages
  const user = await db.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true, email: true, name: true, isActive: true },
  })

  // Return success regardless — prevents email enumeration
  if (!user || !user.isActive) {
    return { success: true, data: { sent: false } }
  }

  // Invalidate any existing unused tokens for this user
  await db.passwordResetToken.deleteMany({
    where: { userId: user.id, usedAt: null },
  })

  // Generate a cryptographically random token
  const token = crypto.randomUUID()
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS)

  await db.passwordResetToken.create({
    data: { userId: user.id, token, expiresAt },
  })

  // Send reset email
  // In production: uncomment and configure your email provider
  // await sendPasswordResetEmail({ email: user.email, name: user.name, token })

  if (process.env.NODE_ENV === "development") {
    // Log token to console in development for easy testing
    console.log(`[DEV] Password reset token for ${user.email}: ${token}`)
    console.log(`[DEV] Reset URL: ${process.env.NEXT_PUBLIC_APP_URL}/reset-password?token=${token}`)
  }

  return { success: true, data: { sent: true } }
}

// ─────────────────────────────────────────────────────────────────
// RESET PASSWORD
// ─────────────────────────────────────────────────────────────────

/**
 * Validates the reset token and updates the user's password.
 * The token is single-use and expires after 1 hour.
 */
export async function resetPasswordAction(data: ResetPasswordInput): Promise<ActionResult> {
  const parsed = ResetPasswordSchema.safeParse(data)
  if (!parsed.success) {
    return {
      success: false,
      error: "Invalid input",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    }
  }

  // Find and validate the token
  const tokenRecord = await db.passwordResetToken.findUnique({
    where: { token: parsed.data.token },
    select: { id: true, userId: true, expiresAt: true, usedAt: true },
  })

  if (!tokenRecord) {
    return { success: false, error: "This reset link is invalid." }
  }

  if (tokenRecord.usedAt) {
    return { success: false, error: "This reset link has already been used." }
  }

  if (tokenRecord.expiresAt < new Date()) {
    return {
      success: false,
      error: "This reset link has expired. Please request a new one.",
    }
  }

  // Hash the new password
  const passwordHash = await bcrypt.hash(parsed.data.password, BCRYPT_ROUNDS)

  // Atomically update password and mark token as used
  await db.$transaction([
    db.user.update({
      where: { id: tokenRecord.userId },
      data: { passwordHash },
    }),
    db.passwordResetToken.update({
      where: { id: tokenRecord.id },
      data: { usedAt: new Date() },
    }),
  ])

  return { success: true, data: undefined }
}

// ─────────────────────────────────────────────────────────────────
// CHANGE PASSWORD (authenticated user)
// ─────────────────────────────────────────────────────────────────

/**
 * Allows an authenticated user to change their own password.
 * Requires the current password as verification.
 */
export async function changePasswordAction(data: ChangePasswordInput): Promise<ActionResult> {
  // Must be authenticated
  const sessionUser = await assertAuth()

  const parsed = ChangePasswordSchema.safeParse(data)
  if (!parsed.success) {
    return {
      success: false,
      error: "Invalid input",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    }
  }

  // Fetch the current password hash
  const user = await db.user.findUnique({
    where: { id: sessionUser.id },
    select: { passwordHash: true },
  })

  if (!user?.passwordHash) {
    return { success: false, error: "Unable to change password." }
  }

  // Verify current password
  const currentValid = await bcrypt.compare(parsed.data.currentPassword, user.passwordHash)
  if (!currentValid) {
    return {
      success: false,
      error: "Current password is incorrect.",
      fieldErrors: { currentPassword: ["Incorrect password"] },
    }
  }

  // Hash and save the new password
  const passwordHash = await bcrypt.hash(parsed.data.newPassword, BCRYPT_ROUNDS)

  await db.user.update({
    where: { id: sessionUser.id },
    data: { passwordHash },
  })

  revalidatePath("/settings")

  return { success: true, data: undefined }
}
