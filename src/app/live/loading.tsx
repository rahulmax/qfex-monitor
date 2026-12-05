import { Grid } from '@/components/ui/card'
import { CardBones, HeaderBones, SkeletonPage, TableBones } from '@/components/ui/skeleton'

/** Live while it loads: activity, then the trade tape beside mark price vs index. */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderBones meta actions />
      <Grid>
        <CardBones stats={4} className="md:col-span-12" />
        <CardBones flush className="md:col-span-12 2xl:col-span-5">
          <TableBones rows={10} dense columns={['w-14', 'w-20', 'w-10', 'w-16', 'w-12']} />
        </CardBones>
        <CardBones flush className="md:col-span-12 2xl:col-span-7">
          <TableBones rows={10} dense columns={['w-20', 'w-16', 'w-16', 'w-12', 'w-20', 'w-14']} />
        </CardBones>
      </Grid>
    </SkeletonPage>
  )
}
