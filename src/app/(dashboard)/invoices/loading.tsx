import { TableSkeleton } from "@/components/shared/TableSkeleton"

export default function InvoicesLoading() {
  return <TableSkeleton rows={8} cols={6} />
}
