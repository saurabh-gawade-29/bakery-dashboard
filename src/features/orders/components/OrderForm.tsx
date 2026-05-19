"use client"

import { useForm, useFieldArray } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { CustomerSearch } from "@/features/customers/components/CustomerSearch"
import { OrderItemRows } from "@/features/orders/components/OrderItemRows"
import {
  CreateOrderSchema,
  ORDER_STATUSES,
  type CreateOrderFormValues,
} from "@/features/orders/schemas/order.schema"
import { createOrderAction, updateOrderAction } from "@/features/orders/actions/order.actions"
import { computeOrderTotals } from "@/features/orders/lib/order.calculations"
import { formatCurrency } from "@/lib/utils/currency"
import type { OrderDetail } from "@/server/repositories/order.repository"
import type { ProductVariantOption } from "@/server/repositories/order.repository"
import type { CustomerSearchResult } from "@/server/repositories/customer.repository"
import { ORDER_STATUS_CONFIG } from "@/features/orders/components/OrderStatusBadge"

interface OrderFormProps {
  mode: "create" | "edit"
  order?: OrderDetail
  variantOptions: ProductVariantOption[]
  customers: CustomerSearchResult[]
  defaultTaxRate?: number
}

export function OrderForm({
  mode,
  order,
  variantOptions,
  customers,
  defaultTaxRate = 0,
}: OrderFormProps) {
  const router = useRouter()
  const [isPending, setIsPending] = useState(false)

  const form = useForm<CreateOrderFormValues>({
    resolver: zodResolver(CreateOrderSchema),
    defaultValues: order
      ? {
          customerId: order.customerId,
          status: order.status as CreateOrderFormValues["status"],
          eventDate: order.eventDate ? order.eventDate.split("T")[0] : null,
          dueDate: order.dueDate ? order.dueDate.split("T")[0] : null,
          staffId: order.staffId ?? null,
          depositAmount: order.depositAmount,
          depositPaid: order.depositPaid,
          discountType: order.discountType ?? undefined,
          discountValue: order.discountValue ?? undefined,
          deliveryFee: order.deliveryFee ?? undefined,
          taxRate: order.taxRate ?? undefined,
          customerNotes: order.customerNotes ?? null,
          internalNotes: order.internalNotes ?? null,
          items: order.items.map((item) => ({
            productVariantId: item.productVariantId,
            productNameSnapshot: item.productNameSnapshot,
            variantLabelSnapshot: item.variantLabelSnapshot,
            quantity: item.quantity,
            unitPrice: item.effectiveUnitPrice,
            unitPriceOverride: item.unitPriceOverride ?? undefined,
            cakeMessage: item.cakeMessage,
            isAddon: item.isAddon,
            customDescription: item.customDescription,
            notes: item.notes,
          })),
        }
      : {
          status: "INQUIRY",
          depositAmount: 0,
          depositPaid: false,
          taxRate: defaultTaxRate > 0 ? defaultTaxRate : undefined,
          items: [],
        },
  })

  const {
    register,
    control,
    watch,
    setValue,
    handleSubmit,
    formState: { errors },
  } = form

  const { fields, append, remove } = useFieldArray({
    control,
    name: "items",
    keyName: "_key",
  })

  // Live totals preview
  const watchedItems = watch("items") ?? []
  const watchedDeliveryFee = watch("deliveryFee")
  const watchedDiscountType = watch("discountType")
  const watchedDiscountValue = watch("discountValue")
  const watchedTaxRate = watch("taxRate")
  const watchedDeposit = watch("depositAmount") ?? 0
  const watchedDepositPaid = watch("depositPaid") ?? false

  const totals = computeOrderTotals({
    items: watchedItems.map((item) => ({
      quantity: Number(item.quantity ?? 1),
      unitPrice:
        item.unitPriceOverride !== undefined
          ? Number(item.unitPriceOverride)
          : Number(item.unitPrice ?? 0),
    })),
    deliveryFee: watchedDeliveryFee ? Number(watchedDeliveryFee) : 0,
    discountType: watchedDiscountType ?? null,
    discountValue: watchedDiscountValue ? Number(watchedDiscountValue) : null,
    taxRate: watchedTaxRate ? Number(watchedTaxRate) : null,
    depositAmount: Number(watchedDeposit),
    depositPaid: watchedDepositPaid,
  })

  const selectedCustomer = watch("customerId")

  async function onSubmit(data: CreateOrderFormValues) {
    setIsPending(true)
    try {
      const result =
        mode === "create" ? await createOrderAction(data) : await updateOrderAction(order!.id, data)

      if (result.success) {
        toast.success(mode === "create" ? "Order created" : "Order updated")
        router.push(`/orders/${result.data!.id}`)
      } else {
        toast.error(result.error)
      }
    } finally {
      setIsPending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* ── Customer ─────────────────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Customer</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <CustomerSearch
            customers={customers}
            value={selectedCustomer ?? ""}
            onSelect={(c) => setValue("customerId", c.id)}
          />
          {errors.customerId && (
            <p className="text-xs text-destructive">{errors.customerId.message}</p>
          )}
        </CardContent>
      </Card>

      {/* ── Order details ─────────────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Order Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="status">Status</Label>
              <select
                id="status"
                {...register("status")}
                className="mt-1 flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {ORDER_STATUS_CONFIG[s as keyof typeof ORDER_STATUS_CONFIG].label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="eventDate">Event date</Label>
              <Input id="eventDate" type="date" {...register("eventDate")} className="mt-1" />
            </div>
            <div>
              <Label htmlFor="dueDate">Due / ready date</Label>
              <Input id="dueDate" type="date" {...register("dueDate")} className="mt-1" />
            </div>
          </div>

          <div>
            <Label htmlFor="customerNotes">Customer notes</Label>
            <Textarea
              id="customerNotes"
              {...register("customerNotes")}
              placeholder="Notes visible to the customer (e.g. on invoice)…"
              rows={2}
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="internalNotes">Internal notes</Label>
            <Textarea
              id="internalNotes"
              {...register("internalNotes")}
              placeholder="Staff-only notes, production reminders…"
              rows={2}
              className="mt-1"
            />
          </div>
        </CardContent>
      </Card>

      {/* ── Items ─────────────────────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Order Items</CardTitle>
        </CardHeader>
        <CardContent>
          <OrderItemRows
            fields={fields as any}
            append={append as any}
            remove={remove}
            register={register}
            watch={watch}
            setValue={setValue}
            variantOptions={variantOptions}
          />
          {errors.items?.root && (
            <p className="mt-2 text-xs text-destructive">{errors.items.root.message}</p>
          )}
          {typeof errors.items?.message === "string" && (
            <p className="mt-2 text-xs text-destructive">{errors.items.message}</p>
          )}
        </CardContent>
      </Card>

      {/* ── Pricing ───────────────────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Pricing</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <Label htmlFor="deliveryFee">Delivery fee (₹)</Label>
              <Input
                id="deliveryFee"
                type="number"
                min={0}
                step={0.01}
                placeholder="0.00"
                {...register("deliveryFee", { valueAsNumber: true })}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="taxRate">Tax rate (%)</Label>
              <Input
                id="taxRate"
                type="number"
                min={0}
                max={100}
                step={0.1}
                placeholder="0"
                {...register("taxRate", { valueAsNumber: true })}
                className="mt-1"
              />
            </div>
          </div>

          {/* Discount */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="discountType">Discount type</Label>
              <select
                id="discountType"
                {...register("discountType")}
                className="mt-1 flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="">None</option>
                <option value="FIXED">Fixed amount (₹)</option>
                <option value="PERCENTAGE">Percentage (%)</option>
              </select>
            </div>
            {watchedDiscountType && (
              <div>
                <Label htmlFor="discountValue">
                  {watchedDiscountType === "FIXED" ? "Amount (₹)" : "Percentage (%)"}
                </Label>
                <Input
                  id="discountValue"
                  type="number"
                  min={0}
                  step={0.01}
                  {...register("discountValue", { valueAsNumber: true })}
                  className="mt-1"
                />
              </div>
            )}
          </div>

          {/* Deposit */}
          <Separator />
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="depositAmount">Deposit amount (₹)</Label>
              <Input
                id="depositAmount"
                type="number"
                min={0}
                step={0.01}
                placeholder="0.00"
                {...register("depositAmount", { valueAsNumber: true })}
                className="mt-1"
              />
            </div>
            <div className="flex items-center gap-3 pt-6">
              <Switch
                id="depositPaid"
                checked={watch("depositPaid") ?? false}
                onCheckedChange={(v) => setValue("depositPaid", v)}
              />
              <Label htmlFor="depositPaid" className="cursor-pointer">
                Deposit received
              </Label>
            </div>
          </div>

          {/* Live totals */}
          <Separator />
          <div className="space-y-2 rounded-lg bg-muted/50 p-4 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{formatCurrency(totals.subtotal)}</span>
            </div>
            {totals.deliveryFee > 0 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Delivery</span>
                <span>{formatCurrency(totals.deliveryFee)}</span>
              </div>
            )}
            {totals.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-600">
                <span>Discount</span>
                <span>−{formatCurrency(totals.discountAmount)}</span>
              </div>
            )}
            {totals.taxAmount > 0 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Tax</span>
                <span>{formatCurrency(totals.taxAmount)}</span>
              </div>
            )}
            <Separator />
            <div className="flex justify-between font-semibold">
              <span>Total</span>
              <span>{formatCurrency(totals.totalAmount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Deposit</span>
              <span className={watchedDepositPaid ? "text-emerald-600" : "text-muted-foreground"}>
                {watchedDepositPaid
                  ? `−${formatCurrency(Number(watchedDeposit))}`
                  : `${formatCurrency(Number(watchedDeposit))} (unpaid)`}
              </span>
            </div>
            <div className="flex justify-between pt-1 text-base font-semibold">
              <span>Balance due</span>
              <span>{formatCurrency(totals.balanceDue)}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── Submit ─────────────────────────────────────────────────── */}
      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending
            ? mode === "create"
              ? "Creating…"
              : "Saving…"
            : mode === "create"
              ? "Create order"
              : "Save changes"}
        </Button>
      </div>
    </form>
  )
}
