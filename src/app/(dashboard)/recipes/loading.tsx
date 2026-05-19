import { TableSkeleton } from "@/components/shared/TableSkeleton"

export default function RecipesLoading() {
  return <TableSkeleton rows={8} cols={5} />
}
