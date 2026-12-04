import { Grid } from '@/components/ui/card'
import {
  BarListBones,
  Bone,
  CardBones,
  HeaderBones,
  KpiBones,
  PlotBones,
  SectionBones,
  SkeletonPage,
  TableBones,
} from '@/components/ui/skeleton'

/** Compare while it loads: the scorecard, the share tiles, the charts under the range control, the venue table, shared tickers, then execution. */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderBones />
      <Grid>
        <CardBones className="md:col-span-12">
          <div className="-mt-2 grid gap-x-12 md:grid-cols-2">
            {[0, 1].map((g) => (
              <div key={g} className={g ? 'max-md:hidden' : undefined}>
                {Array.from({ length: 5 }, (_, k) => (
                  <div key={k} className={k ? 'flex h-11 items-center gap-6' : 'flex h-8 items-center gap-6'}>
                    <Bone className={k ? (k % 2 ? 'h-2.5 w-40' : 'h-2.5 w-32') : 'h-2.5 w-0'} />
                    <Bone className="ml-auto h-2.5 w-14" />
                    <Bone className="h-2.5 w-14" />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </CardBones>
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
        <SectionBones actions />
        <CardBones stats={3} className="md:col-span-12">
          <PlotBones height="lg" unit={false} />
        </CardBones>
        <CardBones className="md:col-span-12 xl:col-span-6">
          <PlotBones />
        </CardBones>
        <CardBones className="md:col-span-12 xl:col-span-6">
          <PlotBones />
        </CardBones>
        <SectionBones />
        <CardBones flush className="md:col-span-12">
          <TableBones rows={5} columns={['w-32', 'w-16', 'w-14', 'w-14', 'w-16', 'w-14']} />
        </CardBones>
        <CardBones className="md:col-span-12">
          <div className="grid gap-x-12 gap-y-4 xl:grid-cols-2">
            <BarListBones rows={5} />
            <div className="hidden xl:block">
              <BarListBones rows={5} />
            </div>
          </div>
        </CardBones>
        <SectionBones note actions />
        <div className="grid grid-cols-2 gap-4 md:col-span-12 xl:grid-cols-4 xl:gap-6">
          {Array.from({ length: 4 }, (_, k) => (
            <KpiBones key={k} />
          ))}
        </div>
        <CardBones className="md:col-span-12 xl:col-span-5">
          <BarListBones rows={6} />
        </CardBones>
        <CardBones className="md:col-span-12 xl:col-span-7">
          <BarListBones rows={6} />
        </CardBones>
      </Grid>
    </SkeletonPage>
  )
}
