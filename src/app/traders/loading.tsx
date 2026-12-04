import { Grid } from '@/components/ui/card'
import { Bone, CardBones, HeaderBones, KpiBones, PlotBones, SkeletonPage, TableBones } from '@/components/ui/skeleton'

/** Traders while it loads: four figures, profit by rank, concentration, the leaderboard. */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderBones meta />
      <Grid>
        <div className="grid grid-cols-2 gap-4 md:col-span-12 xl:grid-cols-4 xl:gap-6">
          {Array.from({ length: 4 }, (_, k) => (
            <KpiBones key={k} />
          ))}
        </div>
        <CardBones className="md:col-span-12 xl:col-span-8">
          <PlotBones height="lg" />
        </CardBones>
        <CardBones stats={3} className="md:col-span-12 xl:col-span-4">
          <div className="flex flex-col gap-6">
            <Bone className="h-2 w-full rounded-full" />
            <div className="flex flex-col gap-3">
              {Array.from({ length: 4 }, (_, k) => (
                <Bone key={k} className={k % 2 ? 'h-3 w-3/5' : 'h-3 w-4/5'} />
              ))}
            </div>
          </div>
        </CardBones>
        <CardBones flush className="overflow-hidden md:col-span-12">
          <TableBones rows={8} columns={['w-32', 'w-16', 'w-14', 'w-16', 'w-16']} />
        </CardBones>
      </Grid>
    </SkeletonPage>
  )
}
