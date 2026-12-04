import { Grid } from '@/components/ui/card'
import { CardBones, HeaderBones, KpiBones, PlotBones, RingBones, SkeletonPage } from '@/components/ui/skeleton'

/** Overview while it loads: the lead tile, six figures, the two daily charts, the class mix. */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderBones actions />
      <Grid>
        <KpiBones size="xl" className="md:col-span-12 xl:col-span-5">
          <div className="h-24 xl:h-32" />
        </KpiBones>
        <div className="grid grid-cols-2 gap-4 md:col-span-12 md:grid-cols-3 xl:col-span-7 xl:gap-6">
          {Array.from({ length: 6 }, (_, k) => (
            <KpiBones key={k} />
          ))}
        </div>
        <CardBones stats={3} className="md:col-span-12 xl:col-span-8">
          <PlotBones />
        </CardBones>
        <CardBones stats={2} className="md:col-span-12 xl:col-span-4">
          <PlotBones />
        </CardBones>
        <CardBones className="md:col-span-7 xl:col-span-8">
          <PlotBones />
        </CardBones>
        <CardBones className="md:col-span-5 xl:col-span-4">
          <div className="flex flex-1 items-center justify-center">
            <RingBones className="size-40" />
          </div>
        </CardBones>
      </Grid>
    </SkeletonPage>
  )
}
