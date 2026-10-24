import { Skeleton } from '@/shared/components/ui/skeleton'

export function VisitSheetSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading visit texts" className="space-y-2 px-4 pb-4">
      <Skeleton className="h-14 w-full" />
      <Skeleton className="h-9 w-48" />
      {[0, 1, 2, 3].map(row => <Skeleton key={row} className="h-20 w-full rounded-lg" />)}
    </div>
  )
}
