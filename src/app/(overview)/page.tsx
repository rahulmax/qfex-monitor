import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { common, overview as t, sessions } from '@/content/copy'
import { getEvents, getSnapshot } from '@/data'
import { dateLong, dateShort, int, pct, share, sharesOf, usd } from '@/lib/format'
import { SESSION_DOT, SESSION_ORDER } from '@/lib/series'
import {
  ClassMixCard,
  ClassStackCard,
  MarketMapCard,
  OiCard,
  TopMarketsCard,
  VolumeCard,
} from '@/components/pages/overview-panels'
import { LatestEventsCard } from '@/components/pages/events-panels'
import { ThisWeek } from '@/components/pages/this-week'
import { Card, Grid } from '@/components/ui/card'
import { CardMark } from '@/components/ui/card-pictograms'
import { CategoryBar } from '@/components/ui/category-bar'
import { Draw } from '@/components/ui/draw'
import { Figure } from '@/components/ui/figure'
import { Kpi } from '@/components/ui/kpi'
import { PageHeader, staleNote } from '@/components/ui/page-header'
import { RangeProvider, RangeSelect } from '@/components/ui/range'
import { SectionHead } from '@/components/ui/section-head'

export default async function OverviewPage() {
  const [snapshot, feed] = await Promise.all([getSnapshot(), getEvents()])
  const { overview: o, daily, classDaily, classes: classTotals, markets, hours, milestones } = snapshot

  const bySession = hours
    ? SESSION_ORDER.flatMap((s) => hours.bySession.filter((row) => row.session === s))
    : []
  const sessionPct = sharesOf(
    bySession.map((row) => row.share),
    1,
  )
  const closedShare = hours
    ? bySession.filter((row) => row.session !== 'open').reduce((a, row) => a + row.share, 0)
    : null
  const conc = o.concentration

  return (
    <RangeProvider>
      <PageHeader title={t.title} description={t.description} asOf={snapshot.asOf} stale={staleNote(snapshot, ['calendar'])} />

      <Grid>
        {/* How big, and how fast it is growing. Every tile is a fixed window, so no control sits over them. */}
        <div className="grid grid-cols-2 gap-4 md:col-span-12 xl:grid-cols-4 xl:gap-6">
          <Kpi
            i={1}
            hero
            pictogram={<CardMark name="volume" />}
            label={t.kpi.vol30d.label}
            value={usd(o.vol30d)}
            delta={o.growth.volume.mom}
            deltaLabel={common.vs.prev30}
            note={t.kpi.vol30d.note.replace('{value}', usd(o.vol24h))}
          />
          {/* The figure is live and the change is between two day-end closes, so the tile names the close it is measured from. */}
          <Kpi
            i={2}
            pictogram={<CardMark name="contracts" />}
            label={t.kpi.oi.label}
            hint={t.kpi.oi.hint
              .replace('{latest}', usd(o.oiSeriesLatest))
              .replace('{day}', dateShort(o.oiSeriesLatestDay))
              .replace('{before}', usd(o.oi30dAgo))}
            value={usd(o.oi)}
            delta={o.growth.oi.mom}
            deltaLabel={common.vs.d30}
            note={t.kpi.oi.close
              .replace('{value}', usd(o.oiSeriesLatest))
              .replace('{day}', dateShort(o.oiSeriesLatestDay))}
          />
          <Kpi
            i={3}
            pictogram={<CardMark name="launch" />}
            label={t.kpi.cumulative.label}
            value={usd(o.cumulativeVolume)}
            note={t.kpi.cumulative.note.replace('{date}', dateLong(o.launch))}
          />
          <Kpi
            i={4}
            pictogram={<CardMark name="fees" />}
            label={t.kpi.fees.label}
            hint={t.kpi.fees.hint.replace('{high}', usd(o.fees30d?.high))}
            value={o.fees30d ? t.kpi.fees.low.replace('{value}', usd(o.fees30d.low)) : usd(null)}
            delta={o.growth.feesLow.mom}
            deltaLabel={common.vs.prev30}
          />
        </div>

        {/* The edge, in one line: how much trades while the reference market is shut. */}
        {hours && closedShare != null ? (
          <Card i={5} pictogram={<CardMark name="night" />} className="md:col-span-12">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:gap-12">
              <div className="shrink-0">
                <h2 className="text-ink-2 text-sm font-medium">{t.offHours.label}</h2>
                <Figure value={share(closedShare)} size="lg" settle i={5} className="mt-2" />
                <p className="num text-ink-3 mt-2 text-xs">
                  {t.offHours.window
                    .replace('{from}', dateShort(hours.from))
                    .replace('{to}', dateShort(hours.to))
                    .replace('{n}', String(hours.markets))}
                </p>
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <p className="text-ink-2 max-w-2xl text-sm text-pretty">{t.offHours.body}</p>
                <Draw>
                  <CategoryBar
                    size="md"
                    ariaLabel={t.offHours.bar}
                    segments={bySession.map((row) => ({
                      key: row.session,
                      label: sessions[row.session].label,
                      value: row.share,
                      dot: SESSION_DOT[row.session],
                    }))}
                  />
                </Draw>
                <ul className="flex flex-wrap gap-x-6 gap-y-1">
                  {bySession.map((row, k) => (
                    <li key={row.session} className="flex items-baseline gap-2 text-xs">
                      <span
                        aria-hidden="true"
                        className={`size-2 shrink-0 self-center rounded-full ${SESSION_DOT[row.session]}`}
                      />
                      <span className="text-ink-2">{sessions[row.session].label}</span>
                      <span className="num text-ink font-semibold">{pct(sessionPct[k], 1)}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href="/hours"
                className="hit text-ink decoration-accent-400 hover:text-grey-50 inline-flex w-fit shrink-0 items-center gap-1 rounded-sm text-sm font-medium underline decoration-2 underline-offset-4 transition-colors duration-150 lg:self-end"
              >
                {t.offHours.link}
                <ArrowRight aria-hidden="true" className="size-3.5" />
              </Link>
            </div>
          </Card>
        ) : null}

        <SectionHead title={common.range.group} actions={<RangeSelect />} i={6} />
        {/* The switch to cumulative sits in the header, so this card carries no mark. */}
        <VolumeCard
          daily={daily}
          milestones={milestones}
          i={7}
          className="md:col-span-12 xl:col-span-8"
        />
        <OiCard
          daily={daily}
          milestones={milestones}
          pictogram={<CardMark name="line" />}
          i={8}
          className="md:col-span-12 xl:col-span-4"
        />
        <ClassStackCard classDaily={classDaily} i={9} className="md:col-span-12 xl:col-span-8" />
        <ClassMixCard
          classDaily={classDaily}
          totals={classTotals}
          footnote={
            conc
              ? t.mix.footnote
                  .replace('{n}', int(conc.marketsTotal))
                  .replace('{small}', int(conc.marketsUnder1mOi))
              : undefined
          }
          pictogram={<CardMark name="share" />}
          i={10}
          className="md:col-span-12 xl:col-span-4"
        />

        <MarketMapCard markets={markets} i={11} className="mt-4 md:col-span-12" />
        <TopMarketsCard markets={markets} i={12} className="md:col-span-12" />
        <ThisWeek
          events={snapshot.calendar}
          meta={snapshot.calendarMeta ?? null}
          now={snapshot.asOf}
          i={13}
          className="md:col-span-12"
        />
        <LatestEventsCard feed={feed} i={14} className="md:col-span-12" />
      </Grid>
    </RangeProvider>
  )
}
