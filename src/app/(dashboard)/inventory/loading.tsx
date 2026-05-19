import { TableSkeleton } from "@/components/shared/TableSkeleton"

export default function InventoryLoading() {
  return <TableSkeleton rows={10} cols={7} />
}
