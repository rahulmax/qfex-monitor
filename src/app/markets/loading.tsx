import { Grid } from '@/components/ui/card'
import { Bone, CardBones, HeaderBones, SkeletonPage, TableBones } from '@/components/ui/skeleton'

/** Markets while it loads: the totals with the class bar, then the table. */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderBones />
      <Grid>
        <CardBones bare className="md:col-span-12">
          <div className="flex flex-col gap-6 xl:flex-row xl:items-center xl:gap-12">
            <div className="flex shrink-0 gap-8">
              {Array.from({ length: 3 }, (_, k) => (
                <div key={k} className="flex flex-col gap-2">
                  <Bone className="h-2.5 w-16" />
                  <Bone className="h-5 w-20" />
                </div>
              ))}
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-3">
              <Bone className="h-2.5 w-32" />
              <Bone className="h-2 w-full rounded-full" />
              <Bone className="h-2.5 w-3/5" />
            </div>
          </div>
        </CardBones>
        <CardBones bare flush className="overflow-hidden md:col-span-12">
          <div className="flex flex-wrap gap-3 p-4 sm:p-6">
            <Bone className="h-9 w-56 rounded-lg" />
            <Bone className="h-9 w-72 max-w-full rounded-lg" />
          </div>
          <TableBones rows={10} columns={['w-28', 'w-16', 'w-14', 'w-16', 'w-16', 'w-14', 'w-20']} spark={6} />
        </CardBones>
      </Grid>
    </SkeletonPage>
  )
}
