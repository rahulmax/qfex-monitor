import { common } from '@/content/copy'
import { Grid } from '@/components/ui/card'
import { CardSkeleton, Skeleton } from '@/components/ui/skeleton'

/**
 * The shape of a page while its data loads: a header, a row of tiles, two charts.
 * Held back a quarter of a second, so a page that arrives quickly never flashes it.
 */
export default function Loading() {
  return (
    <div role="status" aria-label={common.loading} className="animate-fade [animation-delay:240ms]">
      <div className="mb-6 flex flex-col gap-3 lg:mb-8">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-5 w-full max-w-md" />
      </div>
      <Grid>
        <div className="grid grid-cols-2 gap-4 md:col-span-12 xl:grid-cols-4 xl:gap-6">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
        <CardSkeleton tall className="md:col-span-12 xl:col-span-8" />
        <CardSkeleton tall className="md:col-span-12 xl:col-span-4" />
      </Grid>
    </div>
  )
}
