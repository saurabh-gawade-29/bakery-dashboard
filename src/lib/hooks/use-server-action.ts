"use client"

/**
 * use-server-action.ts
 *
 * Thin wrapper around Next.js server actions that adds:
 *  - isPending state
 *  - Toast notifications on success / error (via sonner)
 *  - Optional callbacks: onSuccess, onError
 *
 * @example
 * const { execute, isPending } = useServerAction(createOrderAction, {
 *   onSuccess: (data) => router.push(`/orders/${data.id}`),
 *   successMessage: "Order created",
 * })
 *
 * // In your submit handler:
 * await execute(formData)
 */

import { useState, useCallback } from "react"
import { toast } from "sonner"
import type { ActionResult } from "@/types/api.types"

type ServerAction<TInput, TData> = (input: TInput) => Promise<ActionResult<TData>>

interface UseServerActionOptions<TData> {
  successMessage?: string
  errorMessage?: string
  onSuccess?: (data: TData) => void | Promise<void>
  onError?: (error: string) => void
}

interface UseServerActionReturn<TInput, TData> {
  execute: (input: TInput) => Promise<ActionResult<TData>>
  isPending: boolean
  reset: () => void
}

export function useServerAction<TInput, TData = void>(
  action: ServerAction<TInput, TData>,
  options: UseServerActionOptions<TData> = {}
): UseServerActionReturn<TInput, TData> {
  const [isPending, setIsPending] = useState(false)

  const reset = useCallback(() => setIsPending(false), [])

  const execute = useCallback(
    async (input: TInput): Promise<ActionResult<TData>> => {
      setIsPending(true)
      try {
        const result = await action(input)

        if (result.success) {
          if (options.successMessage) {
            toast.success(options.successMessage)
          }
          if (options.onSuccess) {
            await options.onSuccess(result.data as TData)
          }
        } else {
          const msg = options.errorMessage ?? result.error
          toast.error(msg)
          if (options.onError) {
            options.onError(result.error)
          }
        }

        return result
      } catch (err) {
        const msg = options.errorMessage ?? "An unexpected error occurred"
        toast.error(msg)
        console.error("[useServerAction]", err)
        const fallback: ActionResult<TData> = { success: false, error: msg }
        if (options.onError) options.onError(msg)
        return fallback
      } finally {
        setIsPending(false)
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [action]
  )

  return { execute, isPending, reset }
}
