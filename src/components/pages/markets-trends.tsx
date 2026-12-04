'use client'

import { useMemo } from 'react'
import { classes, markets as copy } from '@/content/copy'
import type { AssetClass, ClassValueDay, Flows, Milestone } from '@/data/types'
import { int, pct, times, usd } from '@/lib/format'
import { CLASS_COLOR, CLASS_DOT, CLASS_ORDER } from '@/lib/series'
import { TimeChart, milestoneMarkers, type SeriesDef } from '@/components/charts/time-series'
import { Card } from '@/components/ui/card'
import { Stat, StatRow } from '@/components/ui/kpi'
import { Legend } from '@/components/ui/legend'
import { RangeLabel, sliceRange, useRange } from '@/components/ui/range'

type CardProps = { flows: Flows; milestones?: Milestone[]; i?: number; className?: string }

const toPct = (v: number | null | undefined) => (v == null ? null : v * 100)

/** Classes with at least one value in the rows. */
const presentIn = (rows: ClassValueDay[]): AssetClass[] => CLASS_ORDER.filter((c) => rows.some((r) => r[c] != null))

const classSeries = (cls: AssetClass[]): SeriesDef[] => cls.map((c) => ({ key: c, label: classes[c].label, color: CLASS_COLOR[c] }))

/** Share of open positions that are long, summed over markets. */
export function PositioningCard({ flows, milestones, i, className }: CardProps) {
  const t = copy.trends.positioning
  const markers = useMemo(() => milestoneMarkers(milestones), [milestones])
  const rows = useMemo(
    () =>
      flows.days
        .filter((r) => r.longs + r.shorts > 0)
        .map((r) => ({ d: r.d, long: (r.longs / (r.longs + r.shorts)) * 100, longs: r.longs, shorts: r.shorts })),
    [flows.days],
  )
  const byDay = useMemo(() => new Map(rows.map((r) => [r.d, r])), [rows])
  const last = rows.at(-1)

  return (
    <Card
      title={t.title}
      lede={t.lede}
      footnote={t.footnote}
      method="positions"
      i={i}
      nested
      className={className}
      summary={
        <StatRow>
          <Stat label={t.stat.now} value={pct(last?.long, 1)} />
          <Stat label={t.stat.longs} value={int(last?.longs)} />
          <Stat label={t.stat.shorts} value={int(last?.shorts)} />
        </StatRow>
      }
    >
      <TimeChart
        rows={rows}
        series={[{ key: 'long', label: t.series, color: 'accent' }]}
        format="pct"
        kind="line"
        autoMin
        height="md"
        fill
        markers={markers}
        ariaLabel={`${t.title}. ${t.stat.now}: ${pct(last?.long, 1)}.`}
        tip={(d) => {
          const r = byDay.get(d)
          if (!r) return null
          return {
            rows: [
              { key: 'share', label: t.tip.share, value: pct(r.long, 1), dot: 'bg-accent-400' },
              { key: 'long', label: t.tip.long, value: int(r.longs) },
              { key: 'short', label: t.tip.short, value: int(r.shorts) },
            ],
          }
        }}
      />
    </Card>
  )
}

/** Taker buys as a share of taker volume, trailing 7 days, by class and for all markets. */
export function BuyingCard({ flows, milestones, i, className }: CardProps) {
  const t = copy.trends.buying
  const { range } = useRange()
  const markers = useMemo(() => milestoneMarkers(milestones), [milestones])
  const cls = useMemo(() => presentIn(flows.buyShare7d), [flows.buyShare7d])
  const rows = useMemo(
    () =>
      flows.buyShare7d.map((r) => {
        const row: Record<string, number | string | null> = { d: r.d, all: toPct(r.all) }
        for (const c of cls) row[c] = toPct(r[c])
        return row as { d: string } & Record<string, number | null>
      }),
    [flows.buyShare7d, cls],
  )
  const net = useMemo(() => sliceRange(flows.days, range).reduce((a, r) => a + r.buy - r.sell, 0), [flows.days, range])
  const last = rows.at(-1)

  return (
    <Card
      title={t.title}
      lede={t.lede}
      footnote={t.footnote}
      method="takerFlow"
      i={i}
      nested
      className={className}
      summary={
        <div className="flex flex-col gap-4">
          <StatRow>
            <Stat label={t.stat.now} value={pct(last?.all as number | null, 1)} />
            <Stat label={t.stat.net} value={usd(net, true)} note={<RangeLabel />} />
          </StatRow>
          <Legend
            items={[
              { key: 'all', label: t.all, dot: 'bg-grey-300' },
              ...cls.map((c) => ({ key: c, label: classes[c].label, dot: CLASS_DOT[c] })),
            ]}
          />
        </div>
      }
    >
      <TimeChart
        rows={rows}
        series={[{ key: 'all', label: t.all, color: 'silver' }, ...classSeries(cls)]}
        format="pct"
        kind="line"
        autoMin
        height="md"
        fill
        markers={markers}
        ariaLabel={`${t.title}. ${t.stat.now}: ${pct(last?.all as number | null, 1)}.`}
      />
    </Card>
  )
}

/** Share of volume and of open interest in the ten largest markets. */
export function ConcentrationCard({ flows, milestones, i, className }: CardProps) {
  const t = copy.trends.concentration
  const markers = useMemo(() => milestoneMarkers(milestones), [milestones])
  const rows = useMemo(() => flows.concentration.map((r) => ({ d: r.d, vol: toPct(r.vol7d), oi: toPct(r.oi) })), [flows.concentration])
  const last = rows.at(-1)

  return (
    <Card
      title={t.title}
      lede={t.lede}
      method="concentration"
      i={i}
      nested
      className={className}
      summary={
        <div className="flex flex-col gap-4">
          <StatRow>
            <Stat label={t.stat.vol} value={pct(last?.vol, 1)} />
            <Stat label={t.stat.oi} value={pct(last?.oi, 1)} />
          </StatRow>
          <Legend
            items={[
              { key: 'vol', label: t.vol, dot: 'bg-accent-400' },
              { key: 'oi', label: t.oi, dot: 'bg-grey-300' },
            ]}
          />
        </div>
      }
    >
      <TimeChart
        rows={rows}
        series={[
          { key: 'vol', label: t.vol, color: 'accent' },
          { key: 'oi', label: t.oi, color: 'silver' },
        ]}
        format="pct"
        kind="line"
        height="md"
        fill
        markers={markers}
        ariaLabel={`${t.title}. ${t.stat.vol}: ${pct(last?.vol, 1)}. ${t.stat.oi}: ${pct(last?.oi, 1)}.`}
      />
    </Card>
  )
}

/** Volume over open interest, trailing 7 days, by class. */
export function TurnoverCard({ flows, milestones, i, className }: CardProps) {
  const t = copy.trends.turnover
  const markers = useMemo(() => milestoneMarkers(milestones), [milestones])
  const cls = useMemo(() => presentIn(flows.turnover7d), [flows.turnover7d])
  const last = flows.turnover7d.at(-1)

  return (
    <Card
      title={t.title}
      lede={t.lede}
      footnote={t.footnote}
      method="turnover"
      i={i}
      nested
      className={className}
      summary={
        <div className="flex flex-col gap-4">
          <StatRow>
            {cls.filter((c) => last?.[c] != null).map((c) => (
              <Stat key={c} size="sm" label={classes[c].label} dot={CLASS_DOT[c]} value={times(last?.[c] ?? null)} />
            ))}
          </StatRow>
        </div>
      }
    >
      <TimeChart
        rows={flows.turnover7d as ({ d: string } & Record<string, number | null>)[]}
        series={classSeries(cls)}
        format="times"
        kind="line"
        height="md"
        fill
        markers={markers}
        ariaLabel={`${t.title}. ${cls.map((c) => `${classes[c].label} ${times(last?.[c] ?? null)}`).join(', ')}.`}
      />
    </Card>
  )
}
