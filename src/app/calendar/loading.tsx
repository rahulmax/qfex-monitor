import { Grid } from '@/components/ui/card'
import { CalendarBones, CardBones, HeaderBones, KpiBones, SkeletonPage } from '@/components/ui/skeleton'

/** Calendar while it loads: four figures, then three dates of events. */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderBones />
      <Grid>
        <div className="grid grid-cols-2 gap-4 md:col-span-12 xl:grid-cols-4 xl:gap-6">
          <KpiBones className="col-span-2 xl:col-span-1" />
          <KpiBones />
          <KpiBones />
          <KpiBones className="col-span-2 xl:col-span-1" />
        </div>
        <CardBones flush className="md:col-span-12">
          <CalendarBones />
        </CardBones>
      </Grid>
    </SkeletonPage>
  )
}
