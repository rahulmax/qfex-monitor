import type { Metadata } from 'next'
import type { CSSProperties } from 'react'
import { classes, hours as t, pageMeta, sessions, venues } from '@/content/copy'
import { getSnapshot } from '@/data'
import { cn } from '@/lib/cn'
import { dateShort, pct, share, sharesOf, times, usd } from '@/lib/format'
import { CLASS_DOT, CLASS_ORDER, SESSION_DOT, SESSION_ORDER } from '@/lib/series'
import { heatmapExtremes } from '@/lib/hours'
import { Heatmap } from '@/components/charts/heatmap'
import { ByWeekendCard, IndexGapCard, OffHoursTrendCard, WeekendCard } from '@/components/pages/hours-panels'
import { Card, Grid } from '@/components/ui/card'
import { CategoryBar } from '@/components/ui/category-bar'
import { Draw } from '@/components/ui/draw'
import { Empty } from '@/components/ui/empty'
import { Figure } from '@/components/ui/figure'
import { Gauge } from '@/components/ui/gauge'
import { Stat, StatRow } from '@/components/ui/kpi'
import { PageHeader, staleNote } from '@/components/ui/page-header'
import { CardMark } from '@/components/ui/card-pictograms'

export const metadata: Metadata = pageMeta(t.title, t.description)

export default async function HoursPage() {
  const snapshot = await getSnapshot()
  const { hours, weekend, premium } = snapshot

  // The weekend study is built on its own, so it shows with or without the hours section.
  const study =
    weekend && weekend.points.length ? (
      <>
        <WeekendCard
          weekend={weekend}
          pictogram={<CardMark name="scatter" />}
          i={5}
          className="md:col-span-12 xl:col-span-7"
        />
        <ByWeekendCard
          weekend={weekend}
          pictogram={<CardMark name="target" />}
          i={6}
          className="md:col-span-12 xl:col-span-5"
        />
      </>
    ) : (
      <Card title={t.weekend.title} lede={t.weekend.lede} i={5} className="md:col-span-12">
        <Empty />
      </Card>
    )

  if (!hours) {
    return (
      <>
        <PageHeader title={t.title} description={t.description} asOf={snapshot.asOf} stale={staleNote(snapshot, ['hours', 'weekend', 'premium', 'share'])} />
        <Grid>
          <Card i={1} className="md:col-span-12">
            <Empty />
          </Card>
          {study}
        </Grid>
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
      <PageHeader title={t.title} description={t.description} asOf={snapshot.asOf} stale={staleNote(snapshot, ['hours', 'weekend', 'premium', 'share'])} meta={window} />
      <Grid>
        {/* Like for like leads: the same tickers on both venues. The all-markets figure has no rival to stand against, so it sits under it. */}
        <Card
          title={vs ? t.vs.title : t.closed.title}
          method="closedShare"
          lede={vs ? t.vs.lede.replace('{n}', String(vs.tickers.length)) : t.closed.lede}
          pictogram={<CardMark name="night" />}
          i={1}
          hero
          className="md:col-span-12 xl:col-span-5"
        >
          <div className="flex flex-1 flex-col justify-between gap-8">
            {vs ? (
              <Draw>
                <ol aria-label={t.vs.title} className="flex flex-col gap-6">
                  {[
                    {
                      key: 'qfex',
                      label: venues.qfex.label,
                      value: vs.qfexClosedShare,
                      dot: 'bg-accent-400',
                      body: 'bg-accent-400/45',
                    },
                    {
                      key: 'xyz',
                      label: venues.xyz.label,
                      value: vs.xyzClosedShare,
                      dot: 'bg-peri-400',
                      body: 'bg-peri-400/45',
                    },
                  ].map((row, k) => (
                    <li key={row.key}>
                      <p className="text-ink-2 flex items-center gap-2 text-sm font-medium">
                        <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full', row.dot)} />
                        {row.label}
                      </p>
                      <Figure value={share(row.value)} size="xl" settle i={1 + k} className="mt-1" />
                      <div className="bg-grey-750 relative mt-3 h-2 rounded-xs">
                        <div
                          className="draw-w absolute inset-y-0 left-0 flex min-w-0.5 items-center justify-end"
                          style={
                            {
                              width: `${Math.min(1, Math.max(0, row.value)) * 100}%`,
                              '--n': k * 45,
                            } as CSSProperties
                          }
                        >
                          <span className={cn('absolute inset-0 rounded-xs', row.body)} />
                          <span className={cn('relative h-3.5 w-0.5 shrink-0 rounded-full', row.dot)} />
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              </Draw>
            ) : null}
            <div className={cn('flex items-center gap-6', !vs && 'flex-col sm:flex-row sm:gap-8')}>
              <Draw className="shrink-0">
                {vs ? (
                  <Gauge value={closed} size="sm" label={`${share(closed)} ${t.closed.gauge}`} />
                ) : (
                  <Gauge value={closed} size="lg" label={`${share(closed)} ${t.closed.gauge}`}>
                    <Figure value={pct(closed * 100)} size="lg" settle i={1} />
                    <p className="text-ink-3 mt-1 text-xs">{t.closed.gauge}</p>
                  </Gauge>
                )}
              </Draw>
              <StatRow>
                {vs ? (
                  <Stat label={t.closed.all.replace('{n}', String(hours.markets))} value={share(closed)} />
                ) : null}
                <Stat
                  label={t.closed.volume}
                  value={usd(closedVol)}
                  note={t.closed.of.replace('{total}', usd(totalVol))}
                />
              </StatRow>
            </div>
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
          method="sessions"
          lede={t.sessions.lede}
          footnote={excluded}
          pictogram={<CardMark name="bars" />}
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
          method="heatmap"
          lede={t.heatmap.lede}
          pictogram={<CardMark name="clock" />}
          footnote={t.heatmap.footnote}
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

        {study}

        {premium && premium.sessions.length ? <IndexGapCard premium={premium} i={7} className="md:col-span-12" /> : null}
      </Grid>
    </>
  )
}
