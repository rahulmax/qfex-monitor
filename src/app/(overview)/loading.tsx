import { Grid } from '@/components/ui/card'
import { BarListBones, Bone, CardBones, HeaderBones, KpiBones, PlotBones, SectionBones, SkeletonPage, TableBones } from '@/components/ui/skeleton'

/** Overview while it loads: four figures, the off-hours line, the charts under the range control, the top markets. */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderBones />
      <Grid>
        <div className="grid grid-cols-2 gap-4 md:col-span-12 xl:grid-cols-4 xl:gap-6">
          {Array.from({ length: 4 }, (_, k) => (
            <KpiBones key={k} />
          ))}
        </div>
        <CardBones bare className="md:col-span-12">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:gap-12">
            <div className="flex shrink-0 flex-col gap-3">
              <Bone className="h-3 w-36" />
              <Bone className="h-7 w-24 rounded-md" />
              <Bone className="h-2.5 w-44" />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-3">
              <Bone className="h-3 w-4/5 max-w-lg" />
              <Bone className="h-3 w-full rounded-xs" />
              <Bone className="h-2.5 w-3/5" />
            </div>
          </div>
        </CardBones>
        <SectionBones actions />
        <CardBones stats={3} className="md:col-span-12 xl:col-span-8">
          <PlotBones />
        </CardBones>
        <CardBones stats={2} className="md:col-span-12 xl:col-span-4">
          <PlotBones />
        </CardBones>
        <CardBones className="md:col-span-12 xl:col-span-8">
          <PlotBones />
        </CardBones>
        <CardBones className="md:col-span-12 xl:col-span-4">
          <BarListBones rows={4} />
        </CardBones>
        <CardBones flush className="mt-4 md:col-span-12">
          <TableBones rows={8} columns={['w-28', 'w-16', 'w-14', 'w-16', 'w-14', 'w-14', 'w-20']} spark={6} />
        </CardBones>
      </Grid>
    </SkeletonPage>
  )
}
