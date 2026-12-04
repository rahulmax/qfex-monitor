import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { classes, common, overview as t } from '@/content/copy'
import { getSnapshot } from '@/data'
import { type FigureParts, change, dateLong, dateShort, int, pctParts, share, times, usd, usdParts } from '@/lib/format'
import { CLASS_DOT, CLASS_ORDER } from '@/lib/series'
import { Spark } from '@/components/charts/spark'
import { ClassMix, ClassStackCard, OiCard, VolumeCard } from '@/components/pages/overview-panels'
import { ClassTag } from '@/components/ui/badge'
import { BarList } from '@/components/ui/bar-list'
import { Card, Grid } from '@/components/ui/card'
import { CategoryBar } from '@/components/ui/category-bar'
import { Delta } from '@/components/ui/delta'
import { Draw } from '@/components/ui/draw'
import { Empty } from '@/components/ui/empty'
import { Figure } from '@/components/ui/figure'
import { Gauge } from '@/components/ui/gauge'
import { Kpi } from '@/components/ui/kpi'
import { PageHeader } from '@/components/ui/page-header'
import { RangeProvider, RangeSelect } from '@/components/ui/range'

/** A lower bound reads as "$1.24M+". */
const atLeast = (parts: FigureParts): FigureParts => (parts.unit || parts.prefix ? { ...parts, unit: `${parts.unit}+` } : parts)

export default async function OverviewPage() {
  const snapshot = await getSnapshot()
  const { overview: o, daily, classDaily, classes: classTotals, markets, hours } = snapshot

  const byVolume = [...markets].sort((a, b) => b.vol24h - a.vol24h).slice(0, 6)
  const byOi = [...markets].sort((a, b) => b.oi - a.oi).slice(0, 6)
  const volTotal = markets.reduce((a, m) => a + m.vol24h, 0)
  const oiTotal = markets.reduce((a, m) => a + m.oi, 0)
  const closedShare = hours ? hours.bySession.filter((s) => s.session !== 'open').reduce((a, s) => a + s.share, 0) : null
  const classCount = classTotals.filter((c) => c.markets > 0).length

  return (
    <RangeProvider>
      <PageHeader title={t.title} description={t.description} asOf={snapshot.asOf} actions={<RangeSelect />} />

      <Grid>
        {/* The headline: one large figure, its week in context, and the last 30 days as bars. */}
        <div style={{ '--i': 1 } as React.CSSProperties} className="surface-card enter flex flex-col p-4 sm:p-6 md:col-span-12 xl:col-span-5">
          <p className="text-ink-2 text-sm font-medium">{t.kpi.vol24h.label}</p>
          <Figure value={usdParts(o.vol24h)} size="xl" settle i={1} className="mt-2" />
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            <span className="text-ink-3">{t.kpi.vol7d.label}</span>
            <span className="num text-ink font-semibold">{usd(o.vol7d)}</span>
            <Delta value={change(o.vol7d, o.vol7dPrev)} label={common.vs.prev7} />
          </div>
          <Draw className="mt-auto flex flex-1 flex-col justify-end pt-6">
            <Spark kind="bars" values={daily.slice(-30).map((d) => d.vol)} label={t.kpi.spark} className="h-20 xl:h-28" />
            <div className="num text-ink-3 mt-2 flex justify-between text-2xs">
              <span>{daily.length >= 30 ? dateShort(daily[daily.length - 30].d) : null}</span>
              <span>{t.kpi.spark}</span>
              <span>{daily.length ? dateShort(daily[daily.length - 1].d) : null}</span>
            </div>
          </Draw>
        </div>

        <div className="grid grid-cols-2 gap-4 md:col-span-12 md:grid-cols-3 xl:col-span-7 xl:gap-6">
          <Kpi i={2} label={t.kpi.oi.label} hint={t.kpi.oi.note} value={usdParts(o.oi)} delta={change(o.oi, o.oi7dAgo)} deltaLabel={common.vs.d7} />
          <Kpi i={3} label={t.kpi.vol30d.label} value={usdParts(o.vol30d)} delta={change(o.vol30d, o.vol30dPrev)} deltaLabel={common.vs.prev30} />
          <Kpi i={4} label={t.kpi.cumulative.label} value={usdParts(o.cumulativeVolume)} note={t.kpi.cumulative.note.replace('{date}', dateLong(o.launch))} />
          <Kpi i={5} label={t.kpi.fees.label} hint={t.kpi.fees.hint} value={atLeast(usdParts(o.fees30d?.low))} note={o.fees30d ? t.kpi.fees.note.replace('{high}', usd(o.fees30d.high)) : undefined} />
          <Kpi i={6} label={t.kpi.turnover.label} value={times(o.turnover30d)} note={t.kpi.turnover.note} />
          <Kpi i={7} label={t.kpi.markets.label} value={int(o.activeMarkets)} note={t.kpi.markets.note.replace('{n}', String(classCount))}>
            <Draw>
              <CategoryBar
                ariaLabel={t.kpi.markets.label}
                segments={CLASS_ORDER.filter((c) => classTotals.some((row) => row.class === c && row.markets > 0)).map((c) => ({
                  key: c,
                  label: classes[c].label,
                  value: classTotals.find((row) => row.class === c)?.markets ?? 0,
                  dot: CLASS_DOT[c],
                }))}
              />
            </Draw>
          </Kpi>
        </div>

        <VolumeCard daily={daily} i={8} className="md:col-span-12 xl:col-span-8" />
        <OiCard daily={daily} i={9} className="md:col-span-12 xl:col-span-4" />

        <ClassStackCard classDaily={classDaily} i={10} className="md:col-span-7 xl:col-span-8" />
        <Card title={t.mix.title} lede={t.mix.lede} i={11} className="md:col-span-5 xl:col-span-4">
          <ClassMix totals={classTotals} />
        </Card>

        <Card title={t.topVolume.title} lede={t.topVolume.lede} i={12} className="md:col-span-6 xl:col-span-4">
          <Draw>
            <BarList
              ranked
              ariaLabel={t.topVolume.title}
              items={byVolume.map((m) => ({
                key: m.ticker,
                label: m.symbol,
                value: m.vol24h,
                display: usd(m.vol24h),
                aside: share(volTotal ? m.vol24h / volTotal : null),
                sub: <ClassTag cls={m.class} short />,
              }))}
            />
          </Draw>
        </Card>
        <Card title={t.topOi.title} lede={t.topOi.lede} i={13} className="md:col-span-6 xl:col-span-4">
          <Draw>
            <BarList
              ranked
              ariaLabel={t.topOi.title}
              items={byOi.map((m) => ({
                key: m.ticker,
                label: m.symbol,
                value: m.oi,
                display: usd(m.oi),
                aside: share(oiTotal ? m.oi / oiTotal : null),
                sub: <ClassTag cls={m.class} short />,
                tone: 'peri' as const,
              }))}
            />
          </Draw>
        </Card>

        <Card title={t.hoursTeaser.title} lede={t.hoursTeaser.lede} i={14} className="md:col-span-12 xl:col-span-4">
          {hours && closedShare != null ? (
            <div className="flex flex-1 flex-col items-center gap-6 sm:flex-row xl:flex-col">
              <Draw>
                <Gauge value={closedShare} size="lg" label={`${share(closedShare)} ${t.hoursTeaser.gauge}`}>
                  <Figure value={pctParts(closedShare * 100)} size="lg" />
                  <p className="text-ink-3 mt-1 max-w-24 text-xs">{t.hoursTeaser.gauge}</p>
                </Gauge>
              </Draw>
              <div className="flex flex-col gap-3 xl:mt-auto">
                <p className="text-ink-2 text-sm">{t.hoursTeaser.body}</p>
                <Link
                  href="/hours"
                  className="text-ink decoration-accent-400 hover:text-grey-50 inline-flex w-fit items-center gap-1 text-sm font-medium underline decoration-2 underline-offset-4 transition-colors duration-150"
                >
                  {t.hoursTeaser.link}
                  <ArrowRight aria-hidden="true" className="size-3.5" />
                </Link>
              </div>
            </div>
          ) : (
            <Empty />
          )}
        </Card>
      </Grid>
    </RangeProvider>
  )
}
