"use client"

import { useForm, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { SubmitButton } from "@/components/forms/SubmitButton"
import { useServerAction } from "@/hooks/use-server-action"
import {
  CreateExpenseSchema,
  UpdateExpenseSchema,
  EXPENSE_CATEGORIES,
  CATEGORY_LABELS,
  type CreateExpenseInput,
  type UpdateExpenseInput,
} from "@/features/expenses/schemas/expense.schema"
import {
  createExpenseAction,
  updateExpenseAction,
} from "@/features/expenses/actions/expense.actions"
import { formatDateInput } from "@/lib/utils/dates"
import type { ExpenseDetail } from "@/server/repositories/expense.repository"
import type { SupplierOption } from "@/features/inventory/queries/inventory.queries"

interface ExpenseFormProps {
  expense?: ExpenseDetail
  suppliers: SupplierOption[]
}

export function ExpenseForm({ expense, suppliers }: ExpenseFormProps) {
  const router = useRouter()
  const isEdit = !!expense

  const createAction = useServerAction(createExpenseAction, {
    onSuccess: ({ id }) => {
      toast.success("Expense recorded")
      router.push(`/expenses/${id}`)
    },
    onError: (err) => toast.error(err),
  })

  const updateAction = useServerAction(
    (input: UpdateExpenseInput) => updateExpenseAction(expense!.id, input),
    {
      onSuccess: () => {
        toast.success("Expense updated")
        router.push(`/expenses/${expense!.id}`)
      },
      onError: (err) => toast.error(err),
    }
  )

  const isPending = isEdit ? updateAction.isPending : createAction.isPending

  const form = useForm<CreateExpenseInput>({
    resolver: zodResolver(isEdit ? UpdateExpenseSchema : CreateExpenseSchema),
    defaultValues: expense
      ? {
          title: expense.title,
          description: expense.description ?? "",
          category: expense.category,
          amount: expense.amount,
          expenseDate: new Date(expense.expenseDate),
          supplierId: expense.supplierId ?? "",
          receiptUrl: expense.receiptUrl ?? "",
          isRecurring: expense.isRecurring,
        }
      : {
          title: "",
          description: "",
          category: undefined,
          amount: undefined,
          expenseDate: new Date(),
          supplierId: "",
          receiptUrl: "",
          isRecurring: false,
        },
  })

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = form

  function onSubmit(data: CreateExpenseInput) {
    if (isEdit) {
      updateAction.execute(data as UpdateExpenseInput)
    } else {
      createAction.execute(data)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Title */}
      <div className="space-y-1.5">
        <Label htmlFor="title">Title *</Label>
        <Input id="title" placeholder="e.g. Monthly rent, Flour restock" {...register("title")} />
        {errors.title && <p className="text-sm text-destructive">{errors.title.message}</p>}
      </div>

      {/* Category + Amount */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="category">Category *</Label>
          <Controller
            name="category"
            control={control}
            render={({ field }) => (
              <Select value={field.value ?? ""} onValueChange={field.onChange}>
                <SelectTrigger id="category">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {EXPENSE_CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {CATEGORY_LABELS[c]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {errors.category && <p className="text-sm text-destructive">{errors.category.message}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="amount">Amount (₹) *</Label>
          <Input
            id="amount"
            type="number"
            step="0.01"
            min="0"
            placeholder="0.00"
            {...register("amount")}
          />
          {errors.amount && <p className="text-sm text-destructive">{errors.amount.message}</p>}
        </div>
      </div>

      {/* Date + Supplier */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="expenseDate">Date *</Label>
          <Input
            id="expenseDate"
            type="date"
            defaultValue={formatDateInput(expense?.expenseDate ?? new Date())}
            {...register("expenseDate")}
          />
          {errors.expenseDate && (
            <p className="text-sm text-destructive">{errors.expenseDate.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="supplierId">Supplier</Label>
          <Controller
            name="supplierId"
            control={control}
            render={({ field }) => (
              <Select value={field.value ?? ""} onValueChange={field.onChange}>
                <SelectTrigger id="supplierId">
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">None</SelectItem>
                  {suppliers.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </div>
      </div>

      {/* Description */}
      <div className="space-y-1.5">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          placeholder="Optional notes about this expense"
          rows={3}
          {...register("description")}
        />
        {errors.description && (
          <p className="text-sm text-destructive">{errors.description.message}</p>
        )}
      </div>

      {/* Receipt URL */}
      <div className="space-y-1.5">
        <Label htmlFor="receiptUrl">Receipt URL</Label>
        <Input id="receiptUrl" type="url" placeholder="https://…" {...register("receiptUrl")} />
        {errors.receiptUrl && (
          <p className="text-sm text-destructive">{errors.receiptUrl.message}</p>
        )}
      </div>

      <Separator />

      {/* Recurring toggle */}
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <Label htmlFor="isRecurring">Recurring expense</Label>
          <p className="text-sm text-muted-foreground">Mark if this expense repeats regularly</p>
        </div>
        <Controller
          name="isRecurring"
          control={control}
          render={({ field }) => (
            <Switch id="isRecurring" checked={field.value} onCheckedChange={field.onChange} />
          )}
        />
      </div>

      <Separator />

      {/* Actions */}
      <div className="flex items-center justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => router.back()} disabled={isPending}>
          Cancel
        </Button>
        <SubmitButton isPending={isPending}>
          {isEdit ? "Save changes" : "Record expense"}
        </SubmitButton>
      </div>
    </form>
  )
}
