import type { Metadata } from 'next'
import { events as t, pageMeta } from '@/content/copy'
import { getEvents, getSnapshot } from '@/data'
import { EventsFeed } from '@/components/pages/events-feed'
import { UpcomingCard } from '@/components/pages/events-panels'
import { Card, Grid } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { PageHeader } from '@/components/ui/page-header'

export const metadata: Metadata = pageMeta(t.title, t.description)

/** The feed comes from the hourly scan; the upcoming list from the snapshot's calendar. */
export default async function EventsPage() {
  const [feed, snapshot] = await Promise.all([getEvents(), getSnapshot()])
  return (
    <>
      <PageHeader title={t.title} description={t.description} meta={t.source} asOf={feed?.updatedAt} />
      <Grid>
        <Card i={1} title={t.feed.title} lede={t.feed.lede} method="events" footnote={t.feed.footnote} className="md:col-span-12 xl:col-span-8">
          {feed ? (
            <EventsFeed events={feed.events} now={feed.updatedAt} />
          ) : (
            <Empty title={t.feed.unavailable.title} body={t.feed.unavailable.body} />
          )}
        </Card>
        <UpcomingCard calendar={snapshot.calendar} now={snapshot.asOf} i={2} className="md:col-span-12 xl:col-span-4 xl:self-start" />
      </Grid>
    </>
  )
}
