import { Badge } from "@/components/ui/badge"
import type { InvoiceStatus } from "@prisma/client"

const STATUS_CONFIG: Record<InvoiceStatus, { label: string; className: string }> = {
  DRAFT: { label: "Draft", className: "border-slate-300 text-slate-500 bg-slate-50" },
  ISSUED: { label: "Issued", className: "border-blue-300 text-blue-700 bg-blue-50" },
  PARTIALLY_PAID: { label: "Partial", className: "border-amber-300 text-amber-700 bg-amber-50" },
  PAID: { label: "Paid", className: "border-emerald-300 text-emerald-700 bg-emerald-50" },
  VOID: { label: "Void", className: "border-slate-300 text-slate-400 bg-slate-50 line-through" },
  OVERDUE: { label: "Overdue", className: "border-red-300 text-red-700 bg-red-50" },
}

interface Props {
  status: InvoiceStatus
  className?: string
}

export function InvoiceStatusBadge({ status, className }: Props) {
  const config = STATUS_CONFIG[status]
  return (
    <Badge
      variant="outline"
      className={`text-xs font-medium ${config.className} ${className ?? ""}`}
    >
      {config.label}
    </Badge>
  )
}
