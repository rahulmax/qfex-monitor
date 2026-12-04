import { Grid } from '@/components/ui/card'
import { Bone, CardBones, HeaderBones, SkeletonPage, TableBones } from '@/components/ui/skeleton'

/** Markets while it loads: the totals with the class bar, the view control, then the table. */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderBones />
      <Grid>
        <CardBones bare className="md:col-span-12">
          <div className="flex flex-col gap-6 xl:flex-row xl:items-center xl:gap-12">
            <div className="flex shrink-0 flex-wrap gap-x-8 gap-y-4">
              {Array.from({ length: 5 }, (_, k) => (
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
        <div className="flex md:col-span-12">
          <Bone on="page" className="h-9 w-full rounded-lg sm:w-72" />
        </div>
        <CardBones bare flush className="md:col-span-12">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4 sm:p-6">
            <Bone className="h-9 w-full rounded-lg sm:order-last sm:w-56" />
            <Bone className="h-8 w-72 max-w-full flex-1 rounded-full sm:max-w-md" />
          </div>
          <TableBones rows={12} columns={['w-28', 'w-16', 'w-14', 'w-16', 'w-16', 'w-14', 'w-20']} spark={6} />
        </CardBones>
      </Grid>
    </SkeletonPage>
  )
}
