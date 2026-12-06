import { Grid } from '@/components/ui/card'
import { CardBones, HeaderBones, PlotBones, SkeletonPage, TableBones } from '@/components/ui/skeleton'

/** A market's live page while it loads: price chart beside both venues, then the gap and the trades. */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderBones meta actions />
      <Grid>
        <CardBones stats={5} className="md:col-span-12 xl:col-span-8">
          <PlotBones height="lg" />
        </CardBones>
        <CardBones className="md:col-span-12 xl:col-span-4">
          <TableBones rows={7} dense columns={['w-20', 'w-16', 'w-16']} />
        </CardBones>
      </Grid>
    </SkeletonPage>
  )
}
