import type { Metadata } from 'next'
import { live as t, pageMeta } from '@/content/copy'
import { getSnapshot } from '@/data'
import { LiveBoard } from '@/components/pages/live-board'
import { Grid } from '@/components/ui/card'
import { LiveStatus } from '@/components/ui/live'
import { PageHeader } from '@/components/ui/page-header'

export const metadata: Metadata = pageMeta(t.title, t.description)

/** Everything here comes from QFEX's market feed in the browser. The snapshot only names the markets and converts currencies. */
export default async function LivePage() {
  const { markets } = await getSnapshot()
  return (
    <>
      <PageHeader title={t.title} description={t.description} meta={t.source} actions={<LiveStatus />} />
      <Grid>
        <LiveBoard markets={markets} />
      </Grid>
    </>
  )
}
