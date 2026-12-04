import type { Metadata } from 'next'
import { common, share as t, venues } from '@/content/copy'
import { getSnapshot } from '@/data'
import { change, int, pctParts, share as fmtShare, usd, usdParts } from '@/lib/format'
import { VENUE_DOT, VENUE_ORDER } from '@/lib/series'
import { Spark } from '@/components/charts/spark'
import { OverlapCard, SharePctCard, VenueHistoryCard } from '@/components/pages/share-panels'
import { BarList, type BarTone } from '@/components/ui/bar-list'
import { Card, Grid } from '@/components/ui/card'
import { CategoryBar } from '@/components/ui/category-bar'
import { Draw } from '@/components/ui/draw'
import { Empty } from '@/components/ui/empty'
import { Figure } from '@/components/ui/figure'
import { Kpi } from '@/components/ui/kpi'
import { Legend } from '@/components/ui/legend'
import { PageHeader } from '@/components/ui/page-header'
import { RangeProvider, RangeSelect } from '@/components/ui/range'

export const metadata: Metadata = { title: t.title, description: t.description }

const TONE: Record<string, BarTone> = { qfex: 'accent', xyz: 'peri', ostium: 'silver', lighterRh: 'steel', variational: 'steel' }

export default async function SharePage() {
  const snapshot = await getSnapshot()
  const data = snapshot.share

  if (!data) {
    return (
      <>
        <PageHeader title={t.title} description={t.description} asOf={snapshot.asOf} />
        <Card i={1}>
          <Empty />
        </Card>
      </>
    )
  }

  const now = data.venues.filter((v) => v.rwaOi != null).sort((a, b) => (b.rwaOi ?? 0) - (a.rwaOi ?? 0))
  const total = now.reduce((a, v) => a + (v.rwaOi ?? 0), 0)
  const qfex = data.venues.find((v) => v.key === 'qfex')
  const qfexShare = qfex?.rwaOi != null && total > 0 ? qfex.rwaOi / total : null
  const rank = now.findIndex((v) => v.key === 'qfex') + 1
  const leader = now[0]
  const keys = VENUE_ORDER.filter((k) => data.history.some((day) => day[k] != null))

  return (
    <RangeProvider>
      <PageHeader title={t.title} description={t.description} asOf={snapshot.asOf} actions={<RangeSelect />} />
      <Grid>
        <Card i={1} className="md:col-span-12 xl:col-span-5">
          <p className="text-ink-2 text-sm font-medium">{t.kpi.share.label}</p>
          <Figure value={pctParts(qfexShare == null ? null : qfexShare * 100, 2)} size="xl" settle i={1} className="mt-2" />
          <p className="text-ink-3 mt-2 max-w-sm text-xs">{t.kpi.share.note}</p>
          <div className="mt-auto flex flex-col gap-3 pt-6">
            <Draw>
              <CategoryBar
                size="md"
                ariaLabel={t.kpi.share.bar}
                segments={now.map((v) => ({ key: v.key, label: venues[v.key].label, value: v.rwaOi ?? 0, dot: VENUE_DOT[v.key] }))}
              />
            </Draw>
            <Legend items={now.map((v) => ({ key: v.key, label: venues[v.key].short, dot: VENUE_DOT[v.key] }))} />
          </div>
        </Card>
        <div className="grid grid-cols-2 gap-4 md:col-span-12 md:grid-cols-3 xl:col-span-7 xl:gap-6">
          <Kpi i={2} label={t.kpi.qfexOi.label} value={usdParts(qfex?.rwaOi)} delta={change(snapshot.overview.oi, snapshot.overview.oi30dAgo)} deltaLabel={common.vs.d30}>
            <Spark values={snapshot.daily.slice(-30).map((day) => day.oi)} label={t.kpi.qfexOi.spark} className="h-auto w-full max-w-36" />
          </Kpi>
          <Kpi i={3} label={t.kpi.total.label} value={usdParts(total)} note={t.kpi.total.note.replace('{n}', String(now.length))}>
            {leader ? (
              <p className="text-ink-3 flex items-center gap-2 text-xs">
                <span aria-hidden="true" className={`size-2 rounded-full ${VENUE_DOT[leader.key]}`} />
                {t.kpi.total.leader.replace('{venue}', venues[leader.key].label).replace('{share}', fmtShare(total ? (leader.rwaOi ?? 0) / total : null))}
              </p>
            ) : null}
          </Kpi>
          <Kpi i={4} label={t.kpi.rank.label} value={rank ? { prefix: '', int: int(rank), frac: '', unit: '' } : '–'} note={t.kpi.rank.of.replace('{n}', String(now.length))} className="col-span-2 md:col-span-1">
            {/* One pip per venue, largest first. The figure above already says the rank. */}
            <div aria-hidden="true" className="flex gap-1">
              {now.map((v) => (
                <span key={v.key} className={`h-1.5 flex-1 rounded-full ${v.key === 'qfex' ? 'bg-accent-400' : 'bg-grey-700'}`} />
              ))}
            </div>
          </Kpi>
        </div>

        <VenueHistoryCard history={data.history} keys={keys} i={5} className="md:col-span-12 xl:col-span-8" />
        <Card title={t.now.title} lede={t.now.lede} i={6} className="md:col-span-12 xl:col-span-4">
          <Draw>
            <BarList
              className="gap-6"
              ariaLabel={t.now.title}
              items={now.map((v) => ({
                key: v.key,
                label: venues[v.key].label,
                value: v.rwaOi ?? 0,
                display: usd(v.rwaOi),
                aside: fmtShare(total ? (v.rwaOi ?? 0) / total : null),
                sub: v.rwaOnly ? undefined : t.now.mixed,
                tone: TONE[v.key],
              }))}
            />
          </Draw>
        </Card>

        <SharePctCard history={data.history} keys={keys} i={7} className="md:col-span-12 xl:col-span-6" />
        <OverlapCard overlap={data.overlap} i={8} className="md:col-span-12 xl:col-span-6" />
      </Grid>
    </RangeProvider>
  )
}
