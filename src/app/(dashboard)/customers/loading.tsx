import { TableSkeleton } from "@/components/shared/TableSkeleton"

export default function CustomersLoading() {
  return <TableSkeleton rows={10} cols={5} />
}
