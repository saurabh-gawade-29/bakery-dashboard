"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  CreateInvoiceSchema,
  type CreateInvoiceValues,
} from "@/features/invoices/schemas/invoice.schema"
import { createInvoiceAction } from "@/features/invoices/actions/invoice.actions"
import type { OrderDetail } from "@/server/repositories/order.repository"

interface NewInvoiceFormProps {
  order: OrderDetail
}

export function NewInvoiceForm({ order }: NewInvoiceFormProps) {
  const router = useRouter()
  const [isPending, setIsPending] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateInvoiceValues>({
    resolver: zodResolver(CreateInvoiceSchema),
    defaultValues: {
      orderId: order.id,
      deliveryFee: order.deliveryFee ?? 0,
      discountType: order.discountType ?? null,
      discountValue: order.discountValue ?? 0,
      taxLabel: "VAT",
      taxRate: order.taxRate ?? 0,
    },
  })

  async function onSubmit(data: CreateInvoiceValues) {
    setIsPending(true)
    try {
      const result = await createInvoiceAction(data)
      if (result.success) {
        toast.success("Invoice created")
        router.push(`/invoices/${result.data.id}`)
      } else {
        toast.error(result.error)
      }
    } finally {
      setIsPending(false)
    }
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Invoice details</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <input type="hidden" {...register("orderId")} />
          <input type="hidden" {...register("deliveryFee", { valueAsNumber: true })} />
          <input type="hidden" {...register("taxRate", { valueAsNumber: true })} />
          <input type="hidden" {...register("discountValue", { valueAsNumber: true })} />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="inv-due">Due date (optional)</Label>
              <Input id="inv-due" type="date" {...register("dueDate")} className="mt-1" />
            </div>

            <div>
              <Label htmlFor="inv-taxlabel">Tax label</Label>
              <Input
                id="inv-taxlabel"
                {...register("taxLabel")}
                placeholder="VAT"
                className="mt-1"
              />
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="inv-notes">Notes (optional)</Label>
              <Textarea
                id="inv-notes"
                {...register("notes")}
                placeholder="Any payment instructions or notes to display on the invoice…"
                rows={3}
                className="mt-1"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="submit" disabled={isPending} size="lg">
              {isPending ? "Creating…" : "Create invoice"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
