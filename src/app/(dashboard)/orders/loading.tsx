import { TableSkeleton } from "@/components/shared/TableSkeleton"

export default function OrdersLoading() {
  return <TableSkeleton rows={10} cols={6} />
}
