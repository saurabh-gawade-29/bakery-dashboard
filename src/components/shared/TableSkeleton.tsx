/**
 * TableSkeleton — drop-in skeleton loader for table pages.
 *
 * Usage:
 *   // In your page's loading.tsx
 *   import { TableSkeleton } from "@/components/shared/TableSkeleton"
 *   export default function Loading() {
 *     return <TableSkeleton rows={8} cols={5} />
 *   }
 */

interface TableSkeletonProps {
  rows?: number
  cols?: number
  /** Show a header search/filter bar above the table */
  withToolbar?: boolean
}

export function TableSkeleton({ rows = 8, cols = 5, withToolbar = true }: TableSkeletonProps) {
  return (
    <div className="animate-pulse space-y-4">
      {/* Toolbar */}
      {withToolbar && (
        <div className="flex items-center justify-between gap-4">
          <div className="h-9 w-64 rounded-md bg-muted" />
          <div className="h-9 w-28 rounded-md bg-muted" />
        </div>
      )}

      {/* Table */}
      <div className="rounded-md border">
        {/* Header row */}
        <div className="flex gap-4 border-b bg-muted/30 px-4 py-3">
          {Array.from({ length: cols }).map((_, i) => (
            <div key={i} className="h-4 flex-1 rounded bg-muted" />
          ))}
        </div>

        {/* Body rows */}
        {Array.from({ length: rows }).map((_, rowIdx) => (
          <div key={rowIdx} className="flex gap-4 border-b px-4 py-3 last:border-b-0">
            {Array.from({ length: cols }).map((_, colIdx) => (
              <div
                key={colIdx}
                className="h-4 flex-1 rounded bg-muted"
                style={{ opacity: 1 - rowIdx * 0.08 }}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
