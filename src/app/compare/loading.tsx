import { Grid } from '@/components/ui/card'
import { BarListBones, Bone, CardBones, HeaderBones, KpiBones, PlotBones, SkeletonPage } from '@/components/ui/skeleton'

/** Market share while it loads: the share tile, three figures, the venue history, the two comparisons. */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderBones actions />
      <Grid>
        <KpiBones size="xl" className="md:col-span-12 xl:col-span-5">
          <div className="flex flex-col gap-3 pt-2">
            <Bone className="h-2 w-full rounded-full" />
            <Bone className="h-2.5 w-3/5" />
          </div>
        </KpiBones>
        <div className="grid grid-cols-2 gap-4 md:col-span-12 md:grid-cols-3 xl:col-span-7 xl:gap-6">
          <KpiBones />
          <KpiBones />
          <KpiBones className="col-span-2 md:col-span-1" />
        </div>
        <CardBones className="md:col-span-12 xl:col-span-8">
          <PlotBones height="lg" />
        </CardBones>
        <CardBones className="md:col-span-12 xl:col-span-4">
          <BarListBones rows={5} />
        </CardBones>
        <CardBones stats={2} className="md:col-span-12 xl:col-span-6">
          <PlotBones unit={false} />
        </CardBones>
        <CardBones className="md:col-span-12 xl:col-span-6">
          <BarListBones rows={6} />
        </CardBones>
      </Grid>
    </SkeletonPage>
  )
}
