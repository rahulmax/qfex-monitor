'use client'

import { useMemo, useState } from 'react'
import { share as t, venues } from '@/content/copy'
import type { Overlap, ShareDay, Venue } from '@/data/types'
import { dateShort, pct, times, usd } from '@/lib/format'
import { VENUE_COLOR, VENUE_DOT } from '@/lib/series'
import { PairedBars } from '@/components/charts/paired'
import { TimeChart } from '@/components/charts/time-series'
import { Card } from '@/components/ui/card'
import { Draw } from '@/components/ui/draw'
import { Stat, StatRow } from '@/components/ui/kpi'
import { Legend } from '@/components/ui/legend'
import { RangeLabel, sliceRange, useRange } from '@/components/ui/range'
import { Segmented } from '@/components/ui/segmented'

type Key = Venue['key']

type Scope = 'all' | 'rest'

/**
 * Open interest by venue over time. QFEX wears the accent; the rest step back.
 * The largest venue can be several times the others, so it can be set aside
 * to read the rest on their own scale.
 */
export function VenueHistoryCard({ history, keys, i, className }: { history: ShareDay[]; keys: Key[]; i?: number; className?: string }) {
  const [scope, setScope] = useState<Scope>('all')
  // The venue to set aside: the largest at the latest reading, when it is not QFEX.
  const largest = useMemo(() => {
    const latest = (k: Key) => history.findLast((day) => day[k] != null)?.[k] ?? 0
    const top = [...keys].sort((x, y) => latest(y) - latest(x))[0]
    return top && top !== 'qfex' ? top : null
  }, [history, keys])
  const shown = scope === 'rest' && largest ? keys.filter((k) => k !== largest) : keys

  return (
    <Card
      title={t.history.title}
      lede={t.history.lede}
      footnote={t.history.footnote}
      i={i}
      className={className}
      actions={
        largest ? (
          <Segmented
            size="sm"
            label={t.history.scope.label}
            value={scope}
            onChange={setScope}
            options={[
              { value: 'all', label: t.history.scope.all },
              { value: 'rest', label: t.history.scope.rest.replace('{venue}', venues[largest].label) },
            ]}
          />
        ) : undefined
      }
      summary={<Legend items={shown.map((k) => ({ key: k, label: venues[k].label, dot: VENUE_DOT[k], line: true }))} />}
    >
      <TimeChart
        rows={history}
        series={shown.map((k) => ({ key: k, label: venues[k].label, color: VENUE_COLOR[k] }))}
        format="usd"
        kind="line"
        height="lg"
        ariaLabel={t.history.title}
      />
    </Card>
  )
}

/** QFEX open interest as a share of the venues charted, day by day. */
export function SharePctCard({ history, keys, i, className }: { history: ShareDay[]; keys: Key[]; i?: number; className?: string }) {
  const { range } = useRange()
  const rows = useMemo(
    () =>
      history.map((day) => {
        const total = keys.reduce((a, k) => a + (day[k] ?? 0), 0)
        return { d: day.d, share: total > 0 && day.qfex != null ? (day.qfex / total) * 100 : null }
      }),
    [history, keys],
  )
  const visible = sliceRange(rows, range).filter((r) => r.share != null) as { d: string; share: number }[]
  const now = visible.at(-1)?.share ?? null
  const latest = visible.at(-1)?.d ?? null
  const high = visible.length ? Math.max(...visible.map((r) => r.share)) : null
  const low = visible.length ? Math.min(...visible.map((r) => r.share)) : null

  return (
    <Card
      title={t.sharePct.title}
      lede={t.sharePct.lede}
      footnote={t.sharePct.footnote}
      i={i}
      className={className}
      summary={
        <StatRow>
          <Stat label={t.sharePct.stat.now} value={pct(now, 2)} note={latest ? dateShort(latest) : <RangeLabel />} />
          <Stat label={t.sharePct.stat.high} value={pct(high, 2)} />
          <Stat label={t.sharePct.stat.low} value={pct(low, 2)} />
        </StatRow>
      }
    >
      <TimeChart rows={rows} series={[{ key: 'share', label: t.sharePct.series, color: 'accent' }]} format="pct" kind="area" height="xl" ariaLabel={t.sharePct.title} className="mt-6" />
    </Card>
  )
}

type Metric = 'oi' | 'vol'

/** The same tickers on QFEX and trade.xyz, as paired bars on one scale. */
export function OverlapCard({ overlap, i, className }: { overlap: Overlap[]; i?: number; className?: string }) {
  const [metric, setMetric] = useState<Metric>('oi')
  const rows = useMemo(() => {
    const pick = (o: Overlap) => (metric === 'oi' ? { a: o.qfexOi, b: o.xyzOi } : { a: o.qfexVol24h, b: o.xyzVol24h })
    return [...overlap]
      .sort((x, y) => pick(y).a - pick(x).a)
      .slice(0, 8)
      .map((o) => {
        const { a, b } = pick(o)
        return { key: o.symbol, label: o.symbol, a, b, aText: usd(a), bText: usd(b), ratio: b > 0 ? a / b : null }
      })
  }, [overlap, metric])

  return (
    <Card
      title={t.overlap.title}
      lede={t.overlap.lede}
      footnote={`${t.overlap.shown.replace('{n}', String(rows.length))} ${t.overlap.footnote}`}
      i={i}
      className={className}
      actions={
        <Segmented
          size="sm"
          label={t.overlap.metric.label}
          value={metric}
          onChange={setMetric}
          options={[
            { value: 'oi', label: t.overlap.metric.oi },
            { value: 'vol', label: t.overlap.metric.vol },
          ]}
        />
      }
      summary={
        <Legend
          items={[
            { key: 'qfex', label: venues.qfex.label, dot: VENUE_DOT.qfex },
            { key: 'xyz', label: venues.xyz.label, dot: VENUE_DOT.xyz },
          ]}
        />
      }
    >
      <Draw key={metric}>
        <PairedBars rows={rows} ariaLabel={t.overlap.title} a={{ label: venues.qfex.label }} b={{ label: venues.xyz.label }} />
      </Draw>
      <p className="sr-only">{rows.map((r) => `${r.label}: ${t.overlap.ratio.replace('{x}', times(r.ratio, 2))}`).join('. ')}</p>
    </Card>
  )
}
