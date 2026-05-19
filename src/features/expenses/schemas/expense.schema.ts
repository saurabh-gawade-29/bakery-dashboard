import { z } from "zod"

export const EXPENSE_CATEGORIES = [
  "INGREDIENTS",
  "EQUIPMENT",
  "PACKAGING",
  "UTILITIES",
  "RENT",
  "MARKETING",
  "STAFF",
  "DELIVERY",
  "MAINTENANCE",
  "OTHER",
] as const

export type ExpenseCategoryValue = (typeof EXPENSE_CATEGORIES)[number]

export const CATEGORY_LABELS: Record<ExpenseCategoryValue, string> = {
  INGREDIENTS: "Ingredients",
  EQUIPMENT: "Equipment",
  PACKAGING: "Packaging",
  UTILITIES: "Utilities",
  RENT: "Rent",
  MARKETING: "Marketing",
  STAFF: "Staff",
  DELIVERY: "Delivery",
  MAINTENANCE: "Maintenance",
  OTHER: "Other",
}

export const CreateExpenseSchema = z.object({
  title: z.string().min(1, "Title is required").max(200, "Title must be 200 characters or less"),
  description: z
    .string()
    .max(1000, "Description must be 1000 characters or less")
    .optional()
    .or(z.literal("")),
  category: z.enum(EXPENSE_CATEGORIES, { required_error: "Category is required" }),
  amount: z.coerce
    .number({ invalid_type_error: "Enter a valid amount" })
    .positive("Amount must be greater than zero")
    .max(9_999_999, "Amount is too large"),
  expenseDate: z.coerce.date({ required_error: "Date is required" }),
  supplierId: z.string().optional().or(z.literal("")),
  receiptUrl: z.string().url("Enter a valid URL").optional().or(z.literal("")),
  isRecurring: z.boolean().default(false),
})

export type CreateExpenseInput = z.infer<typeof CreateExpenseSchema>

export const UpdateExpenseSchema = CreateExpenseSchema.partial()

export type UpdateExpenseInput = z.infer<typeof UpdateExpenseSchema>
