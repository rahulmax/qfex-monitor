import { Grid } from '@/components/ui/card'
import { BarListBones, Bone, CardBones, HeaderBones, KpiBones, PlotBones, SkeletonPage, TableBones } from '@/components/ui/skeleton'

/** Leaderboard while it loads: combined profit with its concentration, profit by rank, then the accounts. */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderBones meta={2} />
      <Grid>
        <KpiBones size="xl" className="md:col-span-12 xl:col-span-5">
          <div className="flex flex-col gap-6 pt-4">
            <div className="flex gap-8">
              {Array.from({ length: 2 }, (_, k) => (
                <div key={k} className="flex flex-col gap-2">
                  <Bone className="h-2.5 w-16" />
                  <Bone className="h-5 w-14" />
                </div>
              ))}
            </div>
            <BarListBones rows={4} />
          </div>
        </KpiBones>
        <CardBones stats={4} className="md:col-span-12 xl:col-span-7">
          <PlotBones height="lg" />
        </CardBones>
        <CardBones flush className="md:col-span-12">
          <TableBones rows={12} columns={['w-32', 'w-16', 'w-14', 'w-16', 'w-16']} />
        </CardBones>
      </Grid>
    </SkeletonPage>
  )
}
