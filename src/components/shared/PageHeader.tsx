import { cn } from "@/lib/utils"

interface PageHeaderProps {
  title: string
  description?: string
  /** Action button(s) rendered flush right — e.g., <Button>New Order</Button> */
  action?: React.ReactNode
  className?: string
}

/**
 * Standard page header used at the top of every dashboard page.
 *
 * Usage:
 *   <PageHeader
 *     title="Orders"
 *     description="Manage and track all customer orders."
 *     action={<Button asChild><Link href="/orders/new">New Order</Link></Button>}
 *   />
 */
export function PageHeader({ title, description, action, className }: PageHeaderProps) {
  return (
    <div
      className={cn("flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between", className)}
    >
      <div className="space-y-1">
        <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  )
}
