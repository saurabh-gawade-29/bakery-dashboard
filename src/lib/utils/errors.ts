/**
 * Base application error — extend for specific error types.
 * Keeps `code` (machine-readable) and `status` (HTTP) alongside the message.
 */
export class AppError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly status: number = 500
  ) {
    super(message)
    this.name = "AppError"
  }
}

/** 404 — entity does not exist or was not found by the given ID. */
export class NotFoundError extends AppError {
  constructor(entity: string, id?: string) {
    super(id ? `${entity} with id "${id}" not found` : `${entity} not found`, "NOT_FOUND", 404)
    this.name = "NotFoundError"
  }
}

/** 403 — user is authenticated but lacks permission for this action. */
export class ForbiddenError extends AppError {
  constructor(message = "You do not have permission to perform this action") {
    super(message, "FORBIDDEN", 403)
    this.name = "ForbiddenError"
  }
}

/** 401 — user is not authenticated. */
export class UnauthorizedError extends AppError {
  constructor(message = "You must be logged in to perform this action") {
    super(message, "UNAUTHORIZED", 401)
    this.name = "UnauthorizedError"
  }
}

/** 400 — input failed validation. Carries per-field error details. */
export class ValidationError extends AppError {
  constructor(
    message: string,
    public readonly fieldErrors?: Record<string, string[]>
  ) {
    super(message, "VALIDATION_ERROR", 400)
    this.name = "ValidationError"
  }
}

/** 409 — action would create a conflicting state (duplicate, insufficient stock). */
export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, "CONFLICT", 409)
    this.name = "ConflictError"
  }
}

/**
 * Extract a user-safe error message from any thrown value.
 * Never leaks internal stack traces to the client.
 */
export function getErrorMessage(error: unknown): string {
  if (error instanceof AppError) return error.message
  if (error instanceof Error) return error.message
  if (typeof error === "string") return error
  return "An unexpected error occurred"
}
