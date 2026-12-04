'use client'

import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useMemo, useState } from 'react'
import { classes, common, overview } from '@/content/copy'
import type { ClassDay, ClassTotal, DayPoint, Market, Milestone } from '@/data/types'
import { change, dateShort, pct, sharesOf, usd } from '@/lib/format'
import { CLASS_COLOR, CLASS_DOT, CLASS_ORDER } from '@/lib/series'
import { TimeChart, milestoneMarkers } from '@/components/charts/time-series'
import { MarketMap, type MapMeasure } from '@/components/charts/treemap'
import { marketColumns } from '@/components/pages/markets-board'
import { BarList, type BarTone } from '@/components/ui/bar-list'
import { Card } from '@/components/ui/card'
import { DataTable } from '@/components/ui/data-table'
import { Delta } from '@/components/ui/delta'
import { Draw } from '@/components/ui/draw'
import { Stat, StatRow } from '@/components/ui/kpi'
import { Legend } from '@/components/ui/legend'
import { RangeLabel, sliceRange, useRange } from '@/components/ui/range'
import { Segmented } from '@/components/ui/segmented'

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

type VolumeMode = 'daily' | 'cumulative'

/** Daily volume as capped bars, or the running total since launch, with the totals for the chosen range above the plot. */
export function VolumeCard({
  daily,
  milestones,
  i,
  className,
}: {
  daily: DayPoint[]
  milestones?: Milestone[]
  i?: number
  className?: string
}) {
  const { range } = useRange()
  const [mode, setMode] = useState<VolumeMode>('daily')
  const rows = useMemo(() => sliceRange(daily, range), [daily, range])
  // The running total starts at launch whatever the range, so the line ends at the all-time figure.
  const cumulative = useMemo(() => {
    let run = 0
    return daily.map((r) => {
      run += r.vol
      return { d: r.d, cum: run }
    })
  }, [daily])
  const markers = useMemo(() => milestoneMarkers(milestones), [milestones])
  const vols = rows.map((r) => r.vol)
  const total = sum(vols)
  const peak = rows.reduce<DayPoint | null>((best, r) => (!best || r.vol > best.vol ? r : best), null)
  const t = overview.volume

  return (
    <Card
      title={t.title}
      lede={mode === 'daily' ? t.lede : t.cumulativeLede}
      footnote={mode === 'daily' ? t.footnote : undefined}
      method="volume"
      i={i}
      nested
      className={className}
      actions={
        <Segmented
          size="sm"
          label={t.mode.label}
          value={mode}
          onChange={setMode}
          options={[
            { value: 'daily', label: t.mode.daily },
            { value: 'cumulative', label: t.mode.cumulative },
          ]}
        />
      }
      summary={
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <StatRow>
            <Stat label={t.stat.total} value={usd(total)} note={<RangeLabel />} />
            <Stat label={t.stat.avg} value={usd(rows.length ? total / rows.length : null)} />
            <Stat label={t.stat.peak} value={usd(peak?.vol)} note={peak ? dateShort(peak.d) : undefined} />
          </StatRow>
          <Legend
            items={
              mode === 'daily'
                ? [
                    { key: 'vol', label: t.series, dot: 'bg-accent-400' },
                    { key: 'avg', label: t.avg, dot: 'bg-grey-300', line: true },
                  ]
                : [{ key: 'cum', label: t.cumulative, dot: 'bg-accent-400' }]
            }
          />
        </div>
      }
    >
      {mode === 'daily' ? (
        <TimeChart
          rows={daily}
          series={[{ key: 'vol', label: t.series, color: 'accent' }]}
          overlay={[{ key: 'vol7dAvg', label: t.avg, color: 'silver' }]}
          format="usd"
          kind="capped"
          height="md"
          fill
          markers={markers}
          ariaLabel={`${t.title}. ${t.stat.total}: ${usd(total)}.`}
        />
      ) : (
        <TimeChart
          rows={cumulative}
          series={[{ key: 'cum', label: t.cumulative, color: 'accent' }]}
          format="usd"
          kind="area"
          height="md"
          fill
          markers={markers}
          ariaLabel={`${t.cumulative}: ${usd(cumulative.at(-1)?.cum)}.`}
        />
      )}
    </Card>
  )
}

/** Open interest as a line, with where it stands and how far it moved in the range. */
export function OiCard({
  daily,
  milestones,
  pictogram,
  i,
  className,
}: {
  daily: DayPoint[]
  milestones?: Milestone[]
  pictogram?: ReactNode
  i?: number
  className?: string
}) {
  const markers = useMemo(() => milestoneMarkers(milestones), [milestones])
  const { range } = useRange()
  const rows = useMemo(() => sliceRange(daily, range), [daily, range])
  const now = rows.at(-1)?.oi ?? null
  const first = rows[0]?.oi ?? null
  const high = rows.reduce<DayPoint | null>((best, r) => (!best || r.oi > best.oi ? r : best), null)
  const t = overview.oi

  return (
    <Card
      title={t.title}
      lede={t.lede}
      method="oi"
      pictogram={pictogram}
      i={i}
      nested
      className={className}
      summary={
        <StatRow>
          <Stat
            label={t.stat.now}
            value={
              <span className="flex items-center gap-2">
                {usd(now)}
                <Delta value={change(now, first)} />
              </span>
            }
            note={<RangeLabel />}
          />
          <Stat label={t.stat.high} value={usd(high?.oi)} note={high ? dateShort(high.d) : undefined} />
        </StatRow>
      }
    >
      <TimeChart
        rows={daily}
        series={[{ key: 'oi', label: t.series, color: 'accent' }]}
        format="usd"
        kind="area"
        height="md"
        fill
        markers={markers}
        ariaLabel={`${t.title}. ${t.stat.now}: ${usd(now)}.`}
      />
    </Card>
  )
}

type Mode = 'stacked' | 'percent'

/** Daily volume by asset class, in dollars or as a share of the day. */
export function ClassStackCard({ classDaily, i, className }: { classDaily: ClassDay[]; i?: number; className?: string }) {
  const [mode, setMode] = useState<Mode>('stacked')
  const t = overview.classStack
  const { range } = useRange()
  // A class with no volume in the range shown stays out of the chart and its legend.
  // Colour belongs to the class, so the others keep theirs.
  const present = useMemo(() => {
    const rows = sliceRange(classDaily, range)
    return CLASS_ORDER.filter((c) => rows.some((row) => row[c] > 0))
  }, [classDaily, range])
  const series = present.map((c) => ({ key: c, label: classes[c].label, color: CLASS_COLOR[c] }))

  return (
    <Card
      title={t.title}
      lede={t.lede}
      method="classes"
      i={i}
      nested
      className={className}
      actions={
        <Segmented
          size="sm"
          label={t.mode.label}
          value={mode}
          onChange={setMode}
          options={[
            { value: 'stacked', label: t.mode.abs },
            { value: 'percent', label: t.mode.pct },
          ]}
        />
      }
      summary={<Legend items={present.map((c) => ({ key: c, label: classes[c].label, dot: CLASS_DOT[c] }))} />}
    >
      <TimeChart
        rows={classDaily}
        series={series}
        format="usd"
        kind={mode}
        height="md"
        totalLabel={common.total}
        ariaLabel={t.title}
        className={mode === 'percent' ? 'mt-6' : undefined}
      />
    </Card>
  )
}

/** Each class's share of volume in the chosen range, with the dollars beside it. Shares add up to exactly 100. */
export function ClassMixCard({
  classDaily,
  totals,
  footnote,
  pictogram,
  i,
  className,
}: {
  classDaily: ClassDay[]
  totals: ClassTotal[]
  footnote?: string
  pictogram?: ReactNode
  i?: number
  className?: string
}) {
  const { range } = useRange()
  const t = overview.mix
  const rows = useMemo(() => {
    const days = sliceRange(classDaily, range)
    const listed = CLASS_ORDER.filter((c) => totals.some((row) => row.class === c && row.markets > 0))
    const vols = listed.map((c) => sum(days.map((d) => d[c])))
    const shares = sharesOf(vols, 1)
    return listed.map((c, k) => ({ cls: c, vol: vols[k], share: shares[k], markets: totals.find((row) => row.class === c)?.markets ?? 0 }))
  }, [classDaily, totals, range])

  return (
    <Card title={t.title} lede={t.lede} footnote={footnote} method="classes" pictogram={pictogram} i={i} nested className={className}>
      <Draw className="flex flex-1 flex-col justify-center">
        <BarList
          ariaLabel={t.title}
          max={100}
          items={rows.map((row) => ({
            key: row.cls,
            label: classes[row.cls].label,
            value: row.share,
            // A real but tiny share must not read as zero.
            display: row.vol > 0 && row.share === 0 ? common.tinyShare : pct(row.share, 1),
            aside: usd(row.vol),
            sub: t.markets.replace('{n}', String(row.markets)),
            tone: CLASS_COLOR[row.cls] as BarTone,
          }))}
        />
      </Draw>
    </Card>
  )
}

/** The market map, sized by volume or by open interest. */
export function MarketMapCard({ markets, i, className }: { markets: Market[]; i?: number; className?: string }) {
  const [measure, setMeasure] = useState<MapMeasure>('volume')
  const t = overview.map
  const present = CLASS_ORDER.filter((c) => markets.some((m) => m.class === c && (measure === 'volume' ? m.vol24h : m.oi) > 0))
  return (
    <Card
      title={t.title}
      lede={t.lede[measure]}
      method="marketMap"
      footnote={t.footnote}
      i={i}
      className={className}
      actions={
        <Segmented
          size="sm"
          label={t.by.label}
          value={measure}
          onChange={setMeasure}
          options={[
            { value: 'volume', label: t.by.volume },
            { value: 'oi', label: t.by.oi },
          ]}
        />
      }
      summary={<Legend items={present.map((c) => ({ key: c, label: classes[c].label, dot: CLASS_DOT[c] }))} />}
    >
      <MarketMap markets={markets} measure={measure} />
    </Card>
  )
}

type Rank = 'volume' | 'oi'

const TOP_ROWS = 8
const TOP_COLUMNS = ['market', 'volume', 'volChange', 'oi', 'oiShare', 'funding', 'spark']

/** The few largest markets, ranked by volume or by open interest, with both figures in every row. */
export function TopMarketsCard({ markets, i, className }: { markets: Market[]; i?: number; className?: string }) {
  const [rank, setRank] = useState<Rank>('volume')
  const t = overview.top
  const rows = useMemo(() => [...markets].sort((a, b) => (rank === 'volume' ? b.vol24h - a.vol24h : b.oi - a.oi)).slice(0, TOP_ROWS), [markets, rank])
  // The table is already ranked, so its headers do not sort.
  const columns = useMemo(() => {
    const maxVol = Math.max(...rows.map((m) => m.vol24h), 0)
    return marketColumns(maxVol)
      .filter((c) => TOP_COLUMNS.includes(c.key))
      .map((c) => ({ ...c, sort: undefined }))
  }, [rows])

  return (
    <Card
      title={t.title}
      lede={t.lede[rank]}
      i={i}
      flush
      className={className}
      bodyClassName="mt-4"
      actions={
        <Segmented
          size="sm"
          label={t.by.label}
          value={rank}
          onChange={setRank}
          options={[
            { value: 'volume', label: t.by.volume },
            { value: 'oi', label: t.by.oi },
          ]}
        />
      }
    >
      <DataTable caption={t.title} columns={columns} rows={rows} rowKey={(m) => m.ticker} sticky={false} />
      <p className="px-4 py-4 sm:px-6">
        <Link
          href="/markets"
          className="hit text-ink decoration-accent-400 hover:text-grey-50 inline-flex w-fit items-center gap-1 rounded-sm text-sm font-medium underline decoration-2 underline-offset-4 transition-colors duration-150"
        >
          {t.link}
          <ArrowRight aria-hidden="true" className="size-3.5" />
        </Link>
      </p>
    </Card>
  )
}
