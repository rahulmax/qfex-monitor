import type { Metadata } from 'next'
import { common, compare as t, overview as home, pageMeta, share as s, venues } from '@/content/copy'
import { getSnapshot } from '@/data'
import type { Share, Snapshot } from '@/data/types'
import { DASH, change, changeOver, dateShort, int, pct, usd } from '@/lib/format'
import { VENUE_DOT, VENUE_ORDER } from '@/lib/series'
import { Spark } from '@/components/charts/spark'
import {
  OverlapCard,
  Scorecard,
  SharePctCard,
  VenueLinesCard,
  VenueTable,
  type ScoreSide,
} from '@/components/pages/compare-panels'
import { ExecutionSection } from '@/components/pages/execution-panels'
import { Card, Grid } from '@/components/ui/card'
import { CategoryBar } from '@/components/ui/category-bar'
import { Draw } from '@/components/ui/draw'
import { Empty } from '@/components/ui/empty'
import { Figure } from '@/components/ui/figure'
import { Kpi } from '@/components/ui/kpi'
import { Legend } from '@/components/ui/legend'
import { PageHeader, staleNote } from '@/components/ui/page-header'
import { RangeProvider, RangeSelect } from '@/components/ui/range'
import { SectionHead } from '@/components/ui/section-head'
import { CardMark } from '@/components/ui/card-pictograms'

export const metadata: Metadata = pageMeta(t.title, t.description)

const share = (v: number | null | undefined, digits = 1) => pct(v == null ? null : v * 100, digits)

/**
 * The page stands on three sections that fail apart: share (venues and volume),
 * hours (the off-hours line of the scorecard) and execution. A missing one
 * leaves an empty state in its place and the rest still shows.
 */
export default async function ComparePage() {
  const snapshot = await getSnapshot()
  const data = snapshot.share
  const execution = snapshot.execution
  const shared = snapshot.hours?.vsXyz

  // The scorecard: the same measure, the same window, for both venues.
  const o = snapshot.overview
  const venue = (key: 'qfex' | 'xyz') => data?.venues.find((v) => v.key === key)
  // A plain helper, not one from the panels file: a server page cannot call a function exported by a client module.
  const oiGrowth = (key: 'qfex' | 'xyz') => changeOver(data?.history ?? [], key, 30)
  const days = data?.xyzVolume?.days ?? []
  const xyzVol = (from: number, to?: number) =>
    days.length >= 60 ? days.slice(from, to).reduce((a, day) => a + day.xyz, 0) : null
  // Share filled from an earlier snapshot is older than the rest of the page. QFEX's own figures then
  // come from this read, so its row is all one date; trade.xyz's are the older ones, and the header says so.
  const shareFresh = !!data && !snapshot.staleSections.includes('share')
  const sides: Record<'qfex' | 'xyz', ScoreSide> = {
    qfex: {
      oiGrowth: shareFresh ? oiGrowth('qfex') : o.growth.oi.mom,
      volGrowth: o.growth.volume.mom,
      vol30: o.vol30d,
      oi: (shareFresh ? venue('qfex')?.rwaOi : null) ?? o.oi,
      offHours: shared?.qfexClosedShare ?? null,
      listed: snapshot.markets.length,
    },
    xyz: {
      oiGrowth: oiGrowth('xyz'),
      volGrowth: change(xyzVol(-30), xyzVol(-60, -30)),
      vol30: xyzVol(-30),
      oi: venue('xyz')?.rwaOi ?? null,
      offHours: shared?.xyzClosedShare ?? null,
      listed: data?.xyzMarkets ?? null,
    },
  }

  return (
    <RangeProvider>
      <PageHeader title={t.title} description={t.description} asOf={snapshot.asOf} stale={staleNote(snapshot, ['share', 'xyzVolume', 'execution', 'hours'])} />
      <Grid>
        <Scorecard
          qfex={sides.qfex}
          xyz={sides.xyz}
          execution={execution?.rows ?? []}
          sharedTickers={shared?.tickers.length ?? null}
          pictogram={<CardMark name="scales" />}
          i={0}
          className="md:col-span-12"
        />
        {data ? (
          <ShareSections data={data} snapshot={snapshot} />
        ) : (
          <Card i={1} className="md:col-span-12">
            <Empty />
          </Card>
        )}
        {execution?.rows.length ? (
          <ExecutionSection
            data={execution}
            marks={{
              spread: <CardMark name="median" />,
              cost10k: <CardMark name="price" />,
              cost100k: <CardMark name="prices" />,
              wins: <CardMark name="medal" />,
              depth: <CardMark name="bars" />,
            }}
            i={12}
          />
        ) : (
          <>
            <SectionHead i={12} id="execution" title={t.section.execution} />
            <Card nested i={13} className="md:col-span-12">
              <Empty />
            </Card>
          </>
        )}
      </Grid>
    </RangeProvider>
  )
}

/** Everything that reads `snapshot.share`: the share tiles, the history charts, the venue table and the shared tickers. */
function ShareSections({ data, snapshot }: { data: Share; snapshot: Snapshot }) {
  const o = snapshot.overview
  const now = data.venues.filter((v) => v.rwaOi != null).sort((a, b) => (b.rwaOi ?? 0) - (a.rwaOi ?? 0))
  const qfex = data.venues.find((v) => v.key === 'qfex')
  const rank = now.findIndex((v) => v.key === 'qfex') + 1
  const keys = VENUE_ORDER.filter((k) => data.history.some((day) => day[k] != null))
  const volume = data.xyzVolume
  // The trailing 7-day share for each of the last 60 days: both 30-day windows the tile compares, without the daily noise.
  const shareTrend = (volume?.days ?? []).slice(-66).flatMap((_, k, days) => {
    if (k < 6) return []
    const week = days.slice(k - 6, k + 1)
    const q = week.reduce((sum, d) => sum + d.qfex, 0)
    const all = week.reduce((sum, d) => sum + d.qfex + d.xyz, 0)
    return all > 0 ? [(q / all) * 100] : []
  })
  // The live headline counts every venue; the history only the ones with a daily series. Say so when the two disagree.
  const differs =
    data.historyLatestQfexShare != null &&
    data.headlineQfexShare != null &&
    data.historyLatestDay &&
    share(data.historyLatestQfexShare, 2) !== share(data.headlineQfexShare, 2)
      ? s.sharePct.differs
          .replace('{n}', String(now.length))
          .replace('{live}', share(data.headlineQfexShare, 2))
          .replace('{m}', String(keys.length))
          .replace('{history}', share(data.historyLatestQfexShare, 2))
          .replace('{date}', dateShort(data.historyLatestDay))
      : undefined

  const close = {
    latest: usd(o.oiSeriesLatest),
    day: dateShort(o.oiSeriesLatestDay),
    before: usd(o.oi30dAgo),
  }

  return (
    <>
        <Card i={1} hero pictogram={<CardMark name="share" />} className="md:col-span-12 xl:col-span-5">
          <p className="text-ink-2 pr-12 text-sm font-medium">{s.kpi.share.label}</p>
          <Figure value={share(data.headlineQfexShare, 2)} size="xl" count i={1} className="mt-2" />
          <p className="text-ink-3 mt-2 max-w-sm text-xs">
            {s.kpi.share.note.replace('{n}', String(now.length))}
          </p>
          <div className="mt-auto flex flex-col gap-3 pt-6">
            <Draw>
              <CategoryBar
                size="md"
                ariaLabel={s.kpi.share.bar}
                segments={now.map((v) => ({
                  key: v.key,
                  label: venues[v.key].label,
                  value: v.rwaOi ?? 0,
                  dot: VENUE_DOT[v.key],
                }))}
              />
            </Draw>
            <Legend
              items={now.map((v) => ({ key: v.key, label: venues[v.key].short, dot: VENUE_DOT[v.key] }))}
            />
          </div>
        </Card>
        <div className="grid grid-cols-2 gap-4 md:col-span-12 md:grid-cols-3 xl:col-span-7 xl:gap-6">
          <Kpi
            i={2}
            label={s.kpi.volShare.label}
            hint={s.kpi.volShare.hint.replace('{n}', String(volume?.markets ?? data.xyzMarkets ?? DASH))}
            value={share(volume?.qfexShare30d)}
            note={
              <>
                {s.kpi.volShare.prev.replace('{value}', share(volume?.qfexShare30dPrev))}
                <span className="mt-1 block">
                  {s.kpi.volShare.week.replace('{value}', share(volume?.qfexShare7d))}
                </span>
              </>
            }
            className="col-span-2 md:col-span-1"
          >
            <Spark values={shareTrend} label={s.kpi.volShare.spark} className="h-auto w-full max-w-36" />
          </Kpi>
          <Kpi
            i={3}
            label={s.kpi.qfexOi.label}
            hint={home.kpi.oi.hint
              .replace('{latest}', close.latest)
              .replace('{day}', close.day)
              .replace('{before}', close.before)}
            value={usd(qfex?.rwaOi)}
            delta={o.growth.oi.mom}
            deltaLabel={common.vs.d30}
            note={home.kpi.oi.close.replace('{value}', close.latest).replace('{day}', close.day)}
          >
            <Spark
              values={snapshot.daily.slice(-30).map((day) => day.oi)}
              label={s.kpi.qfexOi.spark}
              className="h-auto w-full max-w-36"
            />
          </Kpi>
          <Kpi
            i={4}
            label={s.kpi.rank.label}
            value={rank ? int(rank) : '–'}
            note={s.kpi.rank.of.replace('{n}', String(now.length))}
          >
            {/* One pip per venue, largest first. The figure above already says the rank. */}
            <div aria-hidden="true" className="flex gap-1">
              {now.map((v) => (
                <span
                  key={v.key}
                  className={`h-1.5 flex-1 rounded-full ${v.key === 'qfex' ? 'bg-accent-400' : 'bg-grey-700'}`}
                />
              ))}
            </div>
          </Kpi>
        </div>

        <SectionHead i={5} title={common.range.group} actions={<RangeSelect />} />
        <SharePctCard
          history={data.history}
          keys={keys}
          volume={volume?.days ?? []}
          differs={differs}
          i={6}
          className="md:col-span-12"
        />
        <VenueLinesCard
          title={s.lines.oi.title}
          lede={s.lines.oi.lede}
          footnote={now.some((v) => !v.inHistory) ? s.lines.footnote.oi : undefined}
          rows={data.history}
          keys={keys}
          i={7}
          className="md:col-span-12 xl:col-span-6"
        />
        {volume ? (
          <VenueLinesCard
            title={s.lines.vol.title}
            lede={s.lines.vol.lede}
            footnote={s.lines.footnote.vol}
            rows={volume.days}
            keys={['qfex', 'xyz']}
            smooth={7}
            i={8}
            className="md:col-span-12 xl:col-span-6"
          />
        ) : null}

        <SectionHead i={9} title={t.section.venues} />
        <Card
          nested
          title={s.venues.title}
          lede={s.venues.lede}
          pictogram={<CardMark name="globe" />}
          footnote={s.venues.footnote}
          i={10}
          flush
          className="md:col-span-12"
          bodyClassName="mt-4"
        >
          <VenueTable rows={now} history={data.history} />
        </Card>
        <OverlapCard overlap={data.overlap} i={11} className="md:col-span-12" />
    </>
  )
}
