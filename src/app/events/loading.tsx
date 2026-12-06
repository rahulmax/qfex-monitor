import { Grid } from '@/components/ui/card'
import { CardBones, HeaderBones, SkeletonPage, TableBones } from '@/components/ui/skeleton'

/** Events while it loads: the feed, and the next 48 hours beside it. */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderBones meta />
      <Grid>
        <CardBones className="md:col-span-12 xl:col-span-8">
          <TableBones rows={12} dense columns={['w-10', 'w-4', 'w-48']} />
        </CardBones>
        <CardBones className="md:col-span-12 xl:col-span-4">
          <TableBones rows={6} dense columns={['w-20', 'w-28']} />
        </CardBones>
      </Grid>
    </SkeletonPage>
  )
}
