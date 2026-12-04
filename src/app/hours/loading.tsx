import { Grid } from '@/components/ui/card'
import {
  Bone,
  CardBones,
  HeaderBones,
  HeatBones,
  PlotBones,
  RingBones,
  SkeletonPage,
} from '@/components/ui/skeleton'

/** Around the clock while it loads: the two off-hours shares, their trend, sessions, the hour grid, then the weekend charts. */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderBones meta />
      <Grid>
        <CardBones className="md:col-span-12 xl:col-span-5">
          <div className="flex flex-1 flex-col justify-between gap-8">
            <div className="flex flex-col gap-6">
              {[0, 1].map((k) => (
                <div key={k} className="flex flex-col">
                  <Bone className="my-1 h-3 w-20" />
                  <Bone className="mt-2 mb-1 h-8 w-28 sm:h-10" />
                  <Bone className="mt-3 h-2 w-full rounded-xs" />
                </div>
              ))}
            </div>
            <div className="flex items-center gap-6">
              <RingBones className="size-24" />
              <div className="flex flex-col gap-2">
                <Bone className="h-2.5 w-40" />
                <Bone className="h-5 w-16" />
              </div>
            </div>
          </div>
        </CardBones>
        <CardBones stats={3} className="md:col-span-12 xl:col-span-7">
          <PlotBones height="lg" unit={false} />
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
