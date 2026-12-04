import { Grid } from '@/components/ui/card'
import { Bone, CardBones, HeaderBones, HeatBones, PlotBones, RingBones, SkeletonPage } from '@/components/ui/skeleton'

/** Around the clock while it loads: the hour grid, the off-hours gauge, sessions, classes, the daily split. */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderBones meta />
      <Grid>
        <CardBones stats={3} className="md:col-span-12 xl:col-span-8">
          <HeatBones />
        </CardBones>
        <CardBones className="md:col-span-12 xl:col-span-4">
          <div className="flex flex-1 flex-col items-center justify-center gap-6">
            <RingBones className="size-48" />
            <Bone className="h-3 w-2/5" />
          </div>
        </CardBones>
        <CardBones className="md:col-span-12 xl:col-span-5">
          <div className="flex flex-col gap-4">
            <Bone className="h-2 w-full rounded-full" />
            {Array.from({ length: 4 }, (_, k) => (
              <Bone key={k} className={k % 2 ? 'h-3 w-3/5' : 'h-3 w-4/5'} />
            ))}
          </div>
        </CardBones>
        <CardBones className="md:col-span-12 xl:col-span-7">
          <div className="flex flex-1 flex-wrap items-center justify-around gap-x-2 gap-y-8">
            {Array.from({ length: 4 }, (_, k) => (
              <RingBones key={k} className="size-24 sm:size-36" />
            ))}
          </div>
        </CardBones>
        <CardBones className="md:col-span-12 xl:col-span-6">
          <PlotBones height="lg" />
        </CardBones>
        <CardBones className="md:col-span-12 xl:col-span-6">
          <PlotBones height="lg" unit={false} />
        </CardBones>
      </Grid>
    </SkeletonPage>
  )
}
