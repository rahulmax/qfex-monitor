import type { Metadata } from 'next'
import type { CSSProperties } from 'react'
import { calendar as t } from '@/content/copy'
import { getSnapshot } from '@/lib/snapshot'
import { dateDay, int, timeUtc, usdParts } from '@/lib/format'
import { CalendarList } from '@/components/pages/calendar-list'
import { Card, Grid } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Kpi } from '@/components/ui/kpi'
import { PageHeader } from '@/components/ui/page-header'

export const metadata: Metadata = { title: t.title, description: t.description }

export default async function CalendarPage() {
  const snapshot = await getSnapshot()
  const today = snapshot.asOf.slice(0, 10)
  const events = (snapshot.calendar ?? []).filter((e) => e.date >= today)

  if (!events.length) {
    return (
      <>
        <PageHeader title={t.title} description={t.description} asOf={snapshot.asOf} />
        <Card i={1}>
          <Empty title={snapshot.calendar ? t.empty.title : undefined} body={snapshot.calendar ? t.empty.body : undefined} />
        </Card>
      </>
    )
  }

  const sorted = [...events].sort((a, b) => (a.at ?? `${a.date}T23:59`).localeCompare(b.at ?? `${b.date}T23:59`))
  const next = sorted[0]
  const earnings = events.filter((e) => e.kind === 'earnings')
  const economic = events.filter((e) => e.kind === 'economic')
  const reporting = new Map(earnings.filter((e) => e.ticker).map((e) => [e.ticker, e.oi ?? 0]))
  const oiAtRisk = [...reporting.values()].reduce((a, v) => a + v, 0)

  return (
    <>
      <PageHeader title={t.title} description={t.description} asOf={snapshot.asOf} />
      <Grid>
        <div className="grid grid-cols-2 gap-4 md:col-span-12 xl:grid-cols-4 xl:gap-6">
          <div style={{ '--i': 1 } as CSSProperties} className="surface-card enter col-span-2 flex min-w-0 flex-col p-4 sm:p-6 xl:col-span-1">
            <p className="text-ink-2 text-sm font-medium">{t.kpi.next.label}</p>
            <p className="text-ink mt-2 text-lg font-semibold text-balance">{next.title}</p>
            <p className="num text-ink-3 mt-2 text-xs">
              {dateDay(next.date)}
              {next.at ? `, ${timeUtc(next.at)}` : ''}
            </p>
          </div>
          <Kpi i={2} label={t.kpi.earnings.label} value={int(earnings.length)} note={t.kpi.earnings.note} />
          <Kpi i={3} label={t.kpi.economic.label} value={int(economic.length)} />
          <Kpi i={4} label={t.kpi.oiAtRisk.label} value={usdParts(oiAtRisk)} note={t.kpi.oiAtRisk.note} className="col-span-2 xl:col-span-1" />
        </div>
        <Card title={t.list} lede={t.listLede} footnote={t.footnote} i={5} flush className="md:col-span-12" bodyClassName="mt-0">
          <CalendarList events={events} today={today} />
        </Card>
      </Grid>
    </>
  )
}
