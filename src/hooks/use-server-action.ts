"use client"

import { useTransition, useState, useCallback } from "react"
import { toast } from "sonner"
import type { ActionResult } from "@/types/api.types"

interface UseServerActionOptions<T> {
  /** Called with the data payload when the action succeeds. */
  onSuccess?: (data: T) => void
  /** Called with the error message when the action fails. */
  onError?: (error: string) => void
  /** Toast message shown on success — omit to suppress the toast. */
  successMessage?: string
}

interface UseServerActionReturn<TInput, TData> {
  execute: (input: TInput) => Promise<ActionResult<TData> | undefined>
  isPending: boolean
  isSuccess: boolean
  isError: boolean
  error: string | null
  reset: () => void
}

/**
 * Wraps a server action with pending state, success/error handling, and
 * optional toast notifications.
 *
 * @example
 *   const { execute, isPending } = useServerAction(createOrderAction, {
 *     successMessage: "Order created",
 *     onSuccess: ({ orderId }) => router.push(`/orders/${orderId}`),
 *   })
 *
 *   <Button onClick={() => execute(formData)} disabled={isPending}>
 *     Create Order
 *   </Button>
 */
export function useServerAction<TInput, TData>(
  action: (input: TInput) => Promise<ActionResult<TData>>,
  options: UseServerActionOptions<TData> = {}
): UseServerActionReturn<TInput, TData> {
  const { onSuccess, onError, successMessage } = options

  const [isPending, startTransition] = useTransition()
  const [isSuccess, setIsSuccess] = useState(false)
  const [isError, setIsError] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const reset = useCallback(() => {
    setIsSuccess(false)
    setIsError(false)
    setError(null)
  }, [])

  const execute = useCallback(
    (input: TInput): Promise<ActionResult<TData> | undefined> => {
      return new Promise((resolve) => {
        startTransition(async () => {
          try {
            const result = await action(input)
            if (result.success) {
              setIsSuccess(true)
              setIsError(false)
              setError(null)
              if (successMessage) toast.success(successMessage)
              onSuccess?.(result.data as TData)
              resolve(result)
            } else {
              setIsError(true)
              setIsSuccess(false)
              setError(result.error)
              onError?.(result.error)
              resolve(result)
            }
          } catch (err) {
            // Re-throw NEXT_REDIRECT — Next.js must handle navigation errors
            throw err
          }
        })
      })
    },
    [action, onSuccess, onError, successMessage]
  )

  return { execute, isPending, isSuccess, isError, error, reset }
}
