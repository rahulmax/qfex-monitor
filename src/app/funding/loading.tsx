import { Grid } from '@/components/ui/card'
import { Bone, CardBones, HeaderBones, KpiBones, PlotGhost, SkeletonPage, TableBones } from '@/components/ui/skeleton'

/** Funding while it loads: four figures, the carry meter, the distribution, the two tables. */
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
        <CardBones stats={4} className="md:col-span-12 xl:col-span-6">
          <div className="flex flex-1 flex-col justify-center py-10">
            <Bone still className="h-3 w-full rounded-xs" />
          </div>
        </CardBones>
        <CardBones className="md:col-span-12 xl:col-span-6">
          <PlotGhost height="md" gutter={0} />
        </CardBones>
        <CardBones flush className="overflow-hidden md:col-span-12 xl:col-span-6">
          <TableBones rows={8} dense columns={['w-20', 'w-14', 'w-14', 'w-16']} />
        </CardBones>
        <CardBones flush className="overflow-hidden md:col-span-12 xl:col-span-6">
          <TableBones rows={8} dense columns={['w-20', 'w-14', 'w-14', 'w-16']} />
        </CardBones>
      </Grid>
    </SkeletonPage>
  )
}
