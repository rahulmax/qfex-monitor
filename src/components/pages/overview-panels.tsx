'use client'

import { useMemo, useState } from 'react'
import { classes, common, overview } from '@/content/copy'
import type { ClassDay, ClassTotal, DayPoint } from '@/data/types'
import { change, dateShort, pct, share, usd } from '@/lib/format'
import { CLASS_COLOR, CLASS_DOT, CLASS_ORDER, DOT } from '@/lib/series'
import { ChartTip } from '@/components/charts/chart-tip'
import { TimeChart } from '@/components/charts/time-series'
import { DonutChart, type DonutTooltipProps } from '@/components/charts/tremor/DonutChart'
import { Card } from '@/components/ui/card'
import { Delta } from '@/components/ui/delta'
import { Draw } from '@/components/ui/draw'
import { Figure } from '@/components/ui/figure'
import { Stat, StatRow } from '@/components/ui/kpi'
import { Legend } from '@/components/ui/legend'
import { RangeLabel, sliceRange, useRange } from '@/components/ui/range'
import { Segmented } from '@/components/ui/segmented'

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

/** Daily volume as capped bars, with the totals for the chosen range above the plot. */
export function VolumeCard({ daily, i, className }: { daily: DayPoint[]; i?: number; className?: string }) {
  const { range } = useRange()
  const rows = useMemo(() => sliceRange(daily, range), [daily, range])
  const vols = rows.map((r) => r.vol)
  const total = sum(vols)
  const peak = rows.reduce<DayPoint | null>((best, r) => (!best || r.vol > best.vol ? r : best), null)
  const t = overview.volume

  return (
    <Card
      title={t.title}
      lede={t.lede}
      footnote={t.footnote}
      i={i}
      className={className}
      summary={
        <StatRow>
          <Stat label={t.stat.total} value={usd(total)} note={<RangeLabel />} />
          <Stat label={t.stat.avg} value={usd(rows.length ? total / rows.length : null)} />
          <Stat label={t.stat.peak} value={usd(peak?.vol)} note={peak ? dateShort(peak.d) : undefined} />
        </StatRow>
      }
    >
      <TimeChart
        rows={daily}
        series={[{ key: 'vol', label: t.series, color: 'accent' }]}
        format="usd"
        kind="capped"
        height="md"
        ariaLabel={`${t.title}. ${t.stat.total}: ${usd(total)}.`}
      />
    </Card>
  )
}

/** Open interest as a line, with where it stands and how far it moved in the range. */
export function OiCard({ daily, i, className }: { daily: DayPoint[]; i?: number; className?: string }) {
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
      i={i}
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
      i={i}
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

/** The 30-day class mix as a ring, with each class's share and volume listed beside it. */
export function ClassMix({ totals }: { totals: ClassTotal[] }) {
  const ordered = CLASS_ORDER.map((c) => totals.find((row) => row.class === c)).filter((row): row is ClassTotal => !!row && row.vol30d > 0)
  const total = sum(ordered.map((row) => row.vol30d))
  const data = ordered.map((row) => ({ name: classes[row.class].label, value: row.vol30d }))
  const top = ordered.reduce<ClassTotal | null>((best, row) => (!best || row.vol30d > best.vol30d ? row : best), null)

  const Tip = ({ active, payload }: DonutTooltipProps) => {
    if (!active || !payload?.length) return null
    const p = payload[0]
    return (
      <ChartTip
        rows={[{ key: p.category, label: p.category, value: usd(p.value), dot: DOT[p.color], aside: share(total ? p.value / total : null, 0) }]}
      />
    )
  }

  return (
    <div className="@container flex flex-1 flex-col justify-center">
      <div className="flex flex-col items-center gap-6 @md:flex-row @md:gap-8">
      <Draw className="relative shrink-0">
        {/* A thin ring at the donut's size, until the donut draws. */}
        <span aria-hidden="true" className="ghost-mark held border-grey-50/12 absolute inset-0 rounded-full border-8" />
        <DonutChart
          data={data}
          category="name"
          value="value"
          colors={ordered.map((row) => CLASS_COLOR[row.class])}
          customTooltip={Tip}
          className="size-40"
          role="img"
          aria-label={`${overview.mix.title}. ${data.map((d) => `${d.name} ${share(total ? d.value / total : null, 0)}`).join(', ')}.`}
        />
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <Figure value={pct(top && total ? (top.vol30d / total) * 100 : null, 0)} size="md" />
          <p className="text-ink-3 text-xs">{top ? classes[top.class].label : null}</p>
        </div>
      </Draw>
      <ul className="flex w-fit min-w-0 flex-col gap-3">
        {ordered.map((row) => (
          <li key={row.class} className="flex items-baseline gap-2 text-sm">
            <span aria-hidden="true" className={`size-2 shrink-0 self-center rounded-full ${CLASS_DOT[row.class]}`} />
            <span className="text-ink-2">{classes[row.class].label}</span>
            <span className="num text-ink font-semibold">{share(total ? row.vol30d / total : null)}</span>
            <span className="num text-ink-3 text-xs">{usd(row.vol30d)}</span>
          </li>
        ))}
      </ul>
      </div>
    </div>
  )
}
