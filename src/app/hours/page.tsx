import type { Metadata } from 'next'
import { classes, common, hours as t, sessions } from '@/content/copy'
import { getSnapshot } from '@/data'
import { dateShort, pctParts, share, times, usd } from '@/lib/format'
import { CLASS_ORDER, SESSION_DOT, SESSION_ORDER } from '@/lib/series'
import { heatmapExtremes } from '@/lib/hours'
import { Heatmap } from '@/components/charts/heatmap'
import { TimeChart } from '@/components/charts/time-series'
import { WeekendCard } from '@/components/pages/hours-panels'
import { ClassTag } from '@/components/ui/badge'
import { Card, Grid } from '@/components/ui/card'
import { CategoryBar } from '@/components/ui/category-bar'
import { Draw } from '@/components/ui/draw'
import { Empty } from '@/components/ui/empty'
import { Figure } from '@/components/ui/figure'
import { Gauge, type GaugeColor } from '@/components/ui/gauge'
import { Stat, StatRow } from '@/components/ui/kpi'
import { Legend } from '@/components/ui/legend'
import { PageHeader } from '@/components/ui/page-header'

export const metadata: Metadata = { title: t.title, description: t.description }

const CLASS_GAUGE: Record<string, GaugeColor> = { us: 'accent', world: 'peri', commodity: 'amber', index: 'sky', fx: 'rose' }

export default async function HoursPage() {
  const snapshot = await getSnapshot()
  const { hours, weekend } = snapshot

  if (!hours) {
    return (
      <>
        <PageHeader title={t.title} description={t.description} asOf={snapshot.asOf} />
        <Card i={1}>
          <Empty />
        </Card>
      </>
    )
  }

  const closed = hours.bySession.filter((s) => s.session !== 'open').reduce((a, s) => a + s.share, 0)
  const totalVol = hours.bySession.reduce((a, x) => a + x.vol, 0)
  const closedVol = hours.bySession.filter((s) => s.session !== 'open').reduce((a, s) => a + s.vol, 0)
  const bySession = SESSION_ORDER.map((key) => hours.bySession.find((s) => s.session === key)).filter((s) => !!s)
  const byClass = CLASS_ORDER.map((c) => hours.closedShareByClass.find((row) => row.class === c)).filter((row) => !!row)
  const ext = heatmapExtremes(hours.heatmap)
  const meta = t.window.replace('{from}', dateShort(hours.from)).replace('{to}', dateShort(hours.to)).replace('{n}', String(hours.markets))

  return (
    <>
      <PageHeader title={t.title} description={t.description} asOf={snapshot.asOf} meta={meta} />
      <Grid>
        <Card
          title={t.heatmap.title}
          lede={t.heatmap.lede}
          footnote={t.heatmap.footnote}
          i={1}
          className="md:col-span-12 xl:col-span-8"
          summary={
            <StatRow>
              <Stat label={t.heatmap.peak} value={ext.peakLabel} note={`${usd(ext.peak?.vol)} ${t.heatmap.perHour}`} />
              <Stat label={t.heatmap.quiet} value={ext.quietLabel} note={`${usd(ext.quiet?.vol)} ${t.heatmap.perHour}`} />
              <Stat label={t.heatmap.ratio} value={times(ext.peak && ext.quiet?.vol ? ext.peak.vol / ext.quiet.vol : null)} />
            </StatRow>
          }
        >
          <Heatmap cells={hours.heatmap} />
        </Card>

        <Card title={t.closed.title} lede={t.closed.lede} i={2} className="md:col-span-12 xl:col-span-4">
          <div className="flex flex-1 flex-col items-center justify-center gap-6 sm:flex-row sm:gap-8 xl:flex-col xl:gap-6">
            <Draw className="shrink-0">
              <Gauge value={closed} size="lg" label={`${share(closed)} ${t.closed.gauge}`}>
                <Figure value={pctParts(closed * 100)} size="lg" settle i={2} />
                <p className="text-ink-3 mt-1 text-xs">{t.closed.gauge}</p>
              </Gauge>
            </Draw>
            <div className="flex flex-col gap-3 xl:w-full">
              <Stat label={t.closed.volume} value={usd(closedVol)} note={t.closed.of.replace('{total}', usd(totalVol))} />
              <p className="text-ink-3 max-w-xs text-sm xl:max-w-none">{t.closed.note}</p>
            </div>
          </div>
        </Card>

        <Card title={t.sessions.title} lede={t.sessions.lede} i={3} className="md:col-span-12 xl:col-span-5">
          <Draw>
            <CategoryBar
              size="md"
              ariaLabel={t.sessions.title}
              segments={bySession.map((s) => ({ key: s.session, label: sessions[s.session].label, value: s.share, dot: SESSION_DOT[s.session] }))}
            />
          </Draw>
          <ul className="mt-6 flex flex-col gap-4">
            {bySession.map((s) => (
              <li key={s.session} className="flex flex-col gap-0.5">
                <p className="flex items-baseline gap-2 text-sm">
                  <span aria-hidden="true" className={`size-2 shrink-0 self-center rounded-full ${SESSION_DOT[s.session]}`} />
                  <span className="text-ink font-medium">{sessions[s.session].label}</span>
                  <span className="num text-ink font-semibold">{share(s.share)}</span>
                  <span className="num text-ink-3 text-xs">{usd(s.vol)}</span>
                </p>
                <p className="text-ink-3 pl-4 text-xs">{sessions[s.session].note}</p>
              </li>
            ))}
          </ul>
        </Card>

        <Card title={t.byClass.title} lede={t.byClass.lede} i={4} className="md:col-span-12 xl:col-span-7">
          <Draw className="flex flex-1 items-center">
            <ul className="grid w-full grid-cols-3 gap-y-8 sm:flex sm:flex-wrap sm:justify-around sm:gap-x-2">
              {byClass.map((row) => (
                <li key={row.class} className="flex flex-col items-center gap-3 text-center sm:w-40 sm:gap-4">
                  <Gauge value={row.share} size="md" color={CLASS_GAUGE[row.class]} className="max-sm:size-24" label={`${classes[row.class].label}: ${share(row.share)}`}>
                    <span className="num text-ink text-md font-semibold sm:text-xl">{share(row.share, 0)}</span>
                  </Gauge>
                  <div className="flex flex-col items-center gap-0.5">
                    <ClassTag cls={row.class} className="text-ink-2 text-sm" />
                    <p className="num text-ink-3 text-xs">{usd(row.vol)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Draw>
        </Card>

        <Card
          title={t.daily.title}
          lede={t.daily.lede}
          i={5}
          className="md:col-span-12 xl:col-span-6"
          summary={
            <Legend
              items={[
                { key: 'closed', label: t.daily.series.closed, dot: 'bg-accent-400' },
                { key: 'open', label: t.daily.series.open, dot: 'bg-grey-500' },
              ]}
            />
          }
        >
          <TimeChart
            rows={hours.daily}
            series={[
              { key: 'open', label: t.daily.series.open, color: 'steel' },
              { key: 'closed', label: t.daily.series.closed, color: 'accent' },
            ]}
            format="usd"
            kind="stacked"
            ranged={false}
            height="xl"
            fill
            totalLabel={common.total}
            ariaLabel={t.daily.title}
          />
        </Card>

        {weekend && weekend.points.length ? (
          <WeekendCard weekend={weekend} i={6} className="md:col-span-12 xl:col-span-6" />
        ) : (
          <Card title={t.weekend.title} lede={t.weekend.lede} i={6} className="md:col-span-12 xl:col-span-6">
            <Empty />
          </Card>
        )}
      </Grid>
    </>
  )
}
