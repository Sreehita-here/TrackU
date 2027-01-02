type SkeletonProps = {
  className?: string
}

/** A single shimmering skeleton block that matches the Editorial Atelier surface tokens. */
export function Skeleton({ className = '' }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`skeleton-shimmer rounded-lg ${className}`}
    />
  )
}

/** Layout-matched skeleton for the Tick page while data loads. */
export function TickSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true" aria-label="Loading habits">
      <div className="rounded-2xl border border-line bg-surface p-4 elev-sm">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-4">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-8 w-44 rounded-xl" />
          </div>
          <div className="grid grid-cols-7 gap-2 pt-2">
            {Array.from({ length: 28 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-full rounded-md" />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/** Layout-matched skeleton for the Progress bento dashboard. */
export function ProgressSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true" aria-label="Loading progress">
      <Skeleton className="h-28 w-full rounded-2xl" />
      <div className="grid gap-4 wide:grid-cols-3">
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
      </div>
      <Skeleton className="h-44 w-full rounded-2xl" />
      <Skeleton className="h-64 w-full rounded-2xl" />
    </div>
  )
}

/** Layout-matched skeleton for list views (Habits, Todo, Notes). */
export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-2.5" aria-busy="true" aria-label="Loading items">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-14 w-full rounded-xl" />
      ))}
    </div>
  )
}
