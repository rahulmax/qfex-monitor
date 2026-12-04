import { Grid } from '@/components/ui/card'
import { BarListBones, Bone, CardBones, HeaderBones, KpiBones, SkeletonPage, TableBones } from '@/components/ui/skeleton'

/** Execution while it loads: the note, the basis switch, four figures, the two comparisons, the table. */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderBones />
      <Grid>
        <div className="surface-well flex flex-col gap-2 rounded-lg p-4 md:col-span-12">
          <Bone on="page" className="h-3 w-4/5 max-w-2xl" />
          <Bone on="page" className="h-3 w-2/5 max-w-md" />
        </div>
        <div className="flex items-center gap-6 md:col-span-12">
          <Bone on="page" className="h-9 w-56 rounded-lg" />
          <Bone on="page" className="hidden h-3 w-2/5 lg:block" />
        </div>
        <div className="grid grid-cols-2 gap-4 md:col-span-12 xl:grid-cols-4 xl:gap-6">
          {Array.from({ length: 4 }, (_, k) => (
            <KpiBones key={k} />
          ))}
        </div>
        <CardBones className="md:col-span-12 xl:col-span-7">
          <BarListBones rows={8} />
        </CardBones>
        <CardBones className="md:col-span-12 xl:col-span-5">
          <BarListBones rows={8} />
        </CardBones>
        <CardBones flush className="overflow-hidden md:col-span-12">
          <TableBones rows={8} columns={['w-20', 'w-14', 'w-14', 'w-14', 'w-14', 'w-16', 'w-16']} />
        </CardBones>
      </Grid>
    </SkeletonPage>
  )
}
