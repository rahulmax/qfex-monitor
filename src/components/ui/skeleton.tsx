import { cn } from '@/lib/cn'

/** A placeholder block with a slow sheen. Keeps the layout steady while data loads. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn('bg-grey-750 relative overflow-hidden rounded-md', className)}>
      <div className="animate-shimmer via-grey-700 absolute inset-0 bg-linear-to-r from-transparent to-transparent" />
    </div>
  )
}

export function CardSkeleton({ className, tall = false }: { className?: string; tall?: boolean }) {
  return (
    <div className={cn('surface-card flex flex-col gap-4 p-4 sm:p-6', className)}>
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-8 w-40" />
      <Skeleton className={cn('w-full', tall ? 'h-64' : 'h-16')} />
    </div>
  )
}
