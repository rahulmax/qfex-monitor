import type { Metadata } from 'next'
import { classes, hours as t, sessions, venues } from '@/content/copy'
import { getSnapshot } from '@/data'
import { dateShort, pct, share, sharesOf, times, usd } from '@/lib/format'
import { CLASS_DOT, CLASS_ORDER, SESSION_DOT, SESSION_ORDER } from '@/lib/series'
import { heatmapExtremes } from '@/lib/hours'
import { Heatmap } from '@/components/charts/heatmap'
import { ByWeekendCard, OffHoursTrendCard, WeekendCard } from '@/components/pages/hours-panels'
import { BarList } from '@/components/ui/bar-list'
import { Card, Grid } from '@/components/ui/card'
import { CategoryBar } from '@/components/ui/category-bar'
import { Draw } from '@/components/ui/draw'
import { Empty } from '@/components/ui/empty'
import { Figure } from '@/components/ui/figure'
import { Gauge } from '@/components/ui/gauge'
import { Stat, StatRow } from '@/components/ui/kpi'
import { PageHeader } from '@/components/ui/page-header'

export const metadata: Metadata = { title: t.title, description: t.description }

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
  const bySession = SESSION_ORDER.flatMap((key) => hours.bySession.filter((s) => s.session === key))
  const sessionPct = sharesOf(
    bySession.map((s) => s.share),
    1,
  )
  const byClass = CLASS_ORDER.flatMap((c) => hours.closedShareByClass.filter((row) => row.class === c))
  const ext = heatmapExtremes(hours.heatmap)
  const vs = hours.vsXyz
  const window = t.window
    .replace('{from}', dateShort(hours.from))
    .replace('{to}', dateShort(hours.to))
    .replace('{n}', String(hours.markets))
  // Named on the sessions card rather than in the header, where a second line would shift the page as the font loads.
  const excluded = hours.excludedMarkets.length
    ? t.excluded.replace('{list}', hours.excludedMarkets.join(', '))
    : undefined

  return (
    <>
      <PageHeader title={t.title} description={t.description} asOf={snapshot.asOf} meta={window} />
      <Grid>
        {/* The share, then the same measure on trade.xyz: without the second number the first has nothing to stand against. */}
        <Card title={t.closed.title} lede={t.closed.lede} i={1} hero className="md:col-span-12 xl:col-span-5">
          <div className="flex flex-1 flex-col gap-6">
            <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-8">
              <Draw className="shrink-0">
                <Gauge value={closed} size="lg" label={`${share(closed)} ${t.closed.gauge}`}>
                  <Figure value={pct(closed * 100)} size="lg" settle i={1} />
                  <p className="text-ink-3 mt-1 text-xs">{t.closed.gauge}</p>
                </Gauge>
              </Draw>
              <Stat
                label={t.closed.volume}
                value={usd(closedVol)}
                note={t.closed.of.replace('{total}', usd(totalVol))}
              />
            </div>
            {vs ? (
              <div className="mt-auto">
                <h3 className="text-ink text-sm font-semibold">{t.vs.title}</h3>
                <p className="text-ink-3 mt-1 text-sm text-pretty">
                  {t.vs.lede.replace('{n}', String(vs.tickers.length))}
                </p>
                <Draw className="mt-4">
                  <BarList
                    ariaLabel={t.vs.title}
                    max={1}
                    items={[
                      {
                        key: 'qfex',
                        label: venues.qfex.label,
                        value: vs.qfexClosedShare,
                        display: share(vs.qfexClosedShare),
                        tone: 'accent',
                      },
                      {
                        key: 'xyz',
                        label: venues.xyz.label,
                        value: vs.xyzClosedShare,
                        display: share(vs.xyzClosedShare),
                        tone: 'peri',
                      },
                    ]}
                  />
                </Draw>
              </div>
            ) : null}
          </div>
        </Card>

        <OffHoursTrendCard
          all={hours.daily}
          shared={vs ? { qfex: vs.qfexDaily, xyz: vs.xyzDaily, tickers: vs.tickers.length } : null}
          markets={hours.markets}
          i={2}
          className="md:col-span-12 xl:col-span-7"
        />

        <Card
          title={t.sessions.title}
          lede={t.sessions.lede}
          footnote={excluded}
          i={3}
          className="md:col-span-12 xl:col-span-5"
        >
          <Draw>
            <CategoryBar
              size="md"
              ariaLabel={t.sessions.title}
              segments={bySession.map((s) => ({
                key: s.session,
                label: sessions[s.session].label,
                value: s.share,
                dot: SESSION_DOT[s.session],
              }))}
            />
          </Draw>
          <ul className="mt-6 flex flex-col gap-4">
            {bySession.map((s, k) => (
              <li key={s.session} className="flex flex-col gap-0.5">
                <p className="flex items-baseline gap-2 text-sm">
                  <span
                    aria-hidden="true"
                    className={`size-2 shrink-0 self-center rounded-full ${SESSION_DOT[s.session]}`}
                  />
                  <span className="text-ink font-medium">{sessions[s.session].label}</span>
                  <span className="num text-ink font-semibold">{pct(sessionPct[k], 1)}</span>
                  <span className="num text-ink-3 text-xs">{usd(s.vol)}</span>
                </p>
                <p className="text-ink-3 pl-4 text-xs">{sessions[s.session].note}</p>
              </li>
            ))}
          </ul>
          {byClass.length ? (
            <div className="mt-auto pt-6">
              <h3 className="text-ink-3 text-xs">{t.sessions.byClass}</h3>
              <StatRow className="mt-3">
                {byClass.map((row) => (
                  <Stat
                    key={row.class}
                    size="sm"
                    label={classes[row.class].label}
                    dot={CLASS_DOT[row.class]}
                    value={share(row.share, 0)}
                    note={usd(row.vol)}
                  />
                ))}
              </StatRow>
            </div>
          ) : null}
        </Card>

        <Card
          title={t.heatmap.title}
          lede={t.heatmap.lede}
          footnote={`${t.heatmap.footnote} ${hours.method}`}
          i={4}
          className="md:col-span-12 xl:col-span-7"
          summary={
            <StatRow>
              <Stat
                label={t.heatmap.peak}
                value={ext.peakLabel}
                note={`${usd(ext.peak?.vol)} ${t.heatmap.perHour}`}
              />
              <Stat
                label={t.heatmap.quiet}
                value={ext.quietLabel}
                note={`${usd(ext.quiet?.vol)} ${t.heatmap.perHour}`}
              />
              <Stat
                label={t.heatmap.ratio}
                value={times(ext.peak && ext.quiet?.vol ? ext.peak.vol / ext.quiet.vol : null)}
              />
            </StatRow>
          }
        >
          <Heatmap cells={hours.heatmap} />
        </Card>

        {weekend && weekend.points.length ? (
          <>
            <WeekendCard weekend={weekend} i={5} className="md:col-span-12 xl:col-span-7" />
            <ByWeekendCard weekend={weekend} i={6} className="md:col-span-12 xl:col-span-5" />
          </>
        ) : (
          <Card title={t.weekend.title} lede={t.weekend.lede} i={5} className="md:col-span-12">
            <Empty />
          </Card>
        )}
      </Grid>
    </>
  )
}
