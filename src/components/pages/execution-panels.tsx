'use client'

import { useMemo, useState } from 'react'
import { execution as t, venues } from '@/content/copy'
import type { ExecutionRow } from '@/data/types'
import { DASH, bps, usd } from '@/lib/format'
import { VENUE_DOT } from '@/lib/series'
import { DotPlot } from '@/components/charts/dot-plot'
import { Card } from '@/components/ui/card'
import { DataTable, type Column } from '@/components/ui/data-table'
import { Draw } from '@/components/ui/draw'
import { Legend } from '@/components/ui/legend'
import { Segmented } from '@/components/ui/segmented'

export type ExecPair = { symbol: string; qfex: ExecutionRow | null; xyz: ExecutionRow | null }

type Metric = 'spreadBps' | 'cost10kBps' | 'cost100kBps'

const num = (v: number | null | undefined) => (v == null ? DASH : v.toFixed(v >= 100 ? 0 : 1))

/** Cost per ticker on both venues, as dumbbells on one basis-point scale. */
export function CostDotsCard({ pairs, i, className }: { pairs: ExecPair[]; i?: number; className?: string }) {
  const [metric, setMetric] = useState<Metric>('cost10kBps')
  const { rows, max, ticks } = useMemo(() => {
    const list = pairs
      .map((p) => ({ key: p.symbol, label: p.symbol, a: p.qfex?.[metric] ?? null, b: p.xyz?.[metric] ?? null }))
      .filter((r) => r.a != null || r.b != null)
      .sort((x, y) => (x.a ?? Infinity) - (y.a ?? Infinity))
      .map((r) => ({ ...r, aText: num(r.a), bText: num(r.b) }))
    const top = Math.max(...list.flatMap((r) => [r.a ?? 0, r.b ?? 0]), 1)
    const step = [1, 2, 5, 10, 20, 50, 100].find((s) => top / s <= 5) ?? 200
    const limit = Math.ceil(top / step) * step
    return {
      rows: list,
      max: limit,
      ticks: Array.from({ length: Math.round(limit / step) + 1 }, (_, k) => ({ at: k * step, label: k === Math.round(limit / step) ? bps(k * step, 0) : String(k * step) })),
    }
  }, [pairs, metric])

  return (
    <Card
      title={t.dots.title}
      lede={t.dots.lede}
      footnote={t.dots.footnote}
      i={i}
      className={className}
      actions={
        <Segmented
          size="sm"
          label={t.metric.label}
          value={metric}
          onChange={setMetric}
          options={[
            { value: 'spreadBps', label: t.metric.spread },
            { value: 'cost10kBps', label: t.metric.cost10k },
            { value: 'cost100kBps', label: t.metric.cost100k },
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
        <DotPlot rows={rows} max={max} ticks={ticks} ariaLabel={t.dots.title} a={{ label: venues.qfex.label }} b={{ label: venues.xyz.label }} />
      </Draw>
    </Card>
  )
}

/** Every reading, sortable. */
export function ExecutionTable({ rows }: { rows: ExecutionRow[] }) {
  const c = t.table.cols
  const columns: Column<ExecutionRow>[] = [
    { key: 'symbol', header: c.symbol, sort: (r) => r.symbol, cell: (r) => <span className="text-ink font-semibold">{r.symbol}</span> },
    {
      key: 'venue',
      header: c.venue,
      sort: (r) => r.venue,
      cell: (r) => (
        <span className="text-ink-2 inline-flex items-center gap-2">
          <span aria-hidden="true" className={`size-2 rounded-full ${VENUE_DOT[r.venue]}`} />
          {venues[r.venue].label}
        </span>
      ),
    },
    { key: 'spread', header: c.spread, align: 'right', firstDir: 'asc', sort: (r) => r.spreadBps, cell: (r) => bps(r.spreadBps) },
    { key: 'cost10k', header: c.cost10k, align: 'right', firstDir: 'asc', sort: (r) => r.cost10kBps, cell: (r) => bps(r.cost10kBps) },
    { key: 'cost100k', header: c.cost100k, align: 'right', firstDir: 'asc', sort: (r) => r.cost100kBps, cell: (r) => bps(r.cost100kBps) },
    { key: 'fee', header: c.fee, align: 'right', firstDir: 'asc', sort: (r) => r.takerFeeBps, cell: (r) => <span className="text-ink-2">{bps(r.takerFeeBps)}</span> },
    { key: 'depth', header: c.depth, align: 'right', sort: (r) => r.depth10Bps, cell: (r) => usd(r.depth10Bps) },
  ]
  return <DataTable caption={t.table.title} columns={columns} rows={rows} rowKey={(r) => `${r.symbol}-${r.venue}`} initialSort={{ key: 'symbol', dir: 'asc' }} />
}
