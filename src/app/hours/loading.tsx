import { Grid } from '@/components/ui/card'
import {
  BarListBones,
  Bone,
  CardBones,
  HeaderBones,
  HeatBones,
  PlotBones,
  RingBones,
  SkeletonPage,
} from '@/components/ui/skeleton'

/** Around the clock while it loads: the off-hours gauge, its trend, sessions, the hour grid, then the weekend charts. */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderBones meta />
      <Grid>
        <CardBones className="md:col-span-12 xl:col-span-5">
          <div className="flex flex-1 flex-col gap-6">
            <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-8">
              <RingBones className="size-48" />
              <div className="flex flex-col gap-2">
                <Bone className="h-2.5 w-24" />
                <Bone className="h-5 w-20" />
              </div>
            </div>
            <div className="mt-auto">
              <BarListBones rows={2} />
            </div>
          </div>
        </CardBones>
        <CardBones stats={3} className="md:col-span-12 xl:col-span-7">
          <PlotBones unit={false} />
        </CardBones>
        <CardBones className="md:col-span-12 xl:col-span-5">
          <div className="flex flex-col gap-4">
            <Bone className="h-3 w-full rounded-xs" />
            {Array.from({ length: 5 }, (_, k) => (
              <Bone key={k} className={k % 2 ? 'h-3 w-3/5' : 'h-3 w-4/5'} />
            ))}
          </div>
        </CardBones>
        <CardBones stats={3} className="md:col-span-12 xl:col-span-7">
          <HeatBones />
        </CardBones>
        <CardBones stats={5} className="md:col-span-12 xl:col-span-7">
          <PlotBones height="lg" unit={false} />
        </CardBones>
        <CardBones stats={3} className="md:col-span-12 xl:col-span-5">
          <PlotBones height="lg" unit={false} />
        </CardBones>
      </Grid>
    </SkeletonPage>
  )
}
