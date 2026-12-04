'use client'

import { useMemo, useState } from 'react'
import { design as t } from '@/content/design'
import type { HourCell } from '@/data/types'
import { usd } from '@/lib/format'
import { Heatmap } from '@/components/charts/heatmap'
import { TimeChart } from '@/components/charts/time-series'
import { Chip, Chips } from '@/components/ui/controls'
import { DataTable, type Column } from '@/components/ui/data-table'
import { Delta } from '@/components/ui/delta'
import { Legend } from '@/components/ui/legend'
import { Segmented } from '@/components/ui/segmented'
import { CLASS_DOT } from '@/lib/series'

const s = t.components.sample

/* ---------- controls ---------- */

export function ControlsDemo() {
  const [measure, setMeasure] = useState('volume')
  const [cls, setCls] = useState('all')
  const [active, setActive] = useState(false)
  return (
    <div className="flex flex-col gap-6">
      <Segmented
        label={s.segmentedLabel}
        value={measure}
        onChange={setMeasure}
        options={[
          { value: 'volume', label: s.segmentedOptions[0] },
          { value: 'oi', label: s.segmentedOptions[1] },
        ]}
      />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Chips
          label={s.chipsLabel}
          value={cls}
          onChange={setCls}
          options={[
            { value: 'all', label: 'All', count: 237 },
            { value: 'us', label: 'US stocks', dot: CLASS_DOT.us, count: 160 },
            { value: 'commodity', label: 'Commodities', dot: CLASS_DOT.commodity, count: 14 },
          ]}
        />
        <Chip label={s.chipPressed} pressed={active} onChange={setActive} />
      </div>
    </div>
  )
}

/* ---------- table ---------- */

type Row = { id: string; market: string; vol: number; oi: number; change: number }

const ROWS: Row[] = [
  { id: 'AAPL', market: 'AAPL-USD', vol: 12_400_000, oi: 3_100_000, change: 8.4 },
  { id: 'NVDA', market: 'NVDA-USD', vol: 21_900_000, oi: 5_600_000, change: -3.2 },
  { id: 'XAU', market: 'XAU-USD', vol: 9_700_000, oi: 4_200_000, change: 0 },
  { id: 'TSLA', market: 'TSLA-USD', vol: 15_300_000, oi: 2_800_000, change: 21.7 },
  { id: 'SPX', market: 'SPX-USD', vol: 6_100_000, oi: 1_900_000, change: -12.5 },
]

export function TableDemo() {
  const columns: Column<Row>[] = [
    { key: 'market', header: s.tableCols.market, w: 140, sort: (r) => r.market, cell: (r) => <span className="text-ink font-medium">{r.market}</span> },
    { key: 'vol', header: s.tableCols.volume, align: 'right', w: 110, sort: (r) => r.vol, cell: (r) => <span className="num">{usd(r.vol)}</span> },
    { key: 'oi', header: s.tableCols.oi, align: 'right', w: 130, sort: (r) => r.oi, cell: (r) => <span className="num">{usd(r.oi)}</span> },
    {
      key: 'change',
      header: s.tableCols.change,
      align: 'right',
      w: 110,
      sort: (r) => r.change,
      cell: (r) => <Delta value={r.change} variant="plain" />,
    },
  ]
  return (
    <div className="-mx-4 sm:-mx-6">
      <DataTable
        caption={s.tableCaption}
        columns={columns}
        rows={ROWS}
        rowKey={(r) => r.id}
        initialSort={{ key: 'vol', dir: 'desc' }}
        sticky={false}
        dense
      />
    </div>
  )
}

/* ---------- charts ---------- */

/** Sixty days of smooth, repeatable numbers. */
const days = Array.from({ length: 60 }, (_, k) => {
  const date = new Date(Date.UTC(2026, 9, 1 + k))
  const d = date.toISOString().slice(0, 10)
  const wave = Math.sin(k / 4) * 0.25 + Math.sin(k / 1.7) * 0.1
  return { d, qfex: Math.round((9 + k * 0.08 + wave * 4) * 1e6), xyz: Math.round((14 + k * 0.05 + wave * 5) * 1e6) }
})

export function TimeDemo({ kind }: { kind: 'capped' | 'line' }) {
  const series = useMemo(
    () =>
      kind === 'capped'
        ? [{ key: 'qfex', label: s.legendLabels.qfex, color: 'accent' as const }]
        : [
            { key: 'qfex', label: s.legendLabels.qfex, color: 'accent' as const },
            { key: 'xyz', label: s.legendLabels.xyz, color: 'peri' as const },
          ],
    [kind],
  )
  return (
    <>
      {kind === 'line' ? <Legend className="mb-3" items={[{ key: 'qfex', label: s.legendLabels.qfex, dot: 'bg-accent-400', line: true }, { key: 'xyz', label: s.legendLabels.xyz, dot: 'bg-peri-400', line: true }]} /> : null}
      <TimeChart rows={days} series={series} format="usd" kind={kind} ranged={false} height="sm" ariaLabel={s.timeLabel} />
    </>
  )
}

const cells: HourCell[] = Array.from({ length: 7 }, (_, dow) =>
  Array.from({ length: 24 }, (_, hour) => {
    const weekday = dow < 5
    const session = weekday ? Math.exp(-(((hour - 11) / 4.5) ** 2)) : 0.08
    const night = weekday ? 0.12 : 0.05
    return { dow, hour, vol: Math.round((session + night + (hour % 3) * 0.01) * 4_000_000) }
  }),
).flat()

export function HeatDemo() {
  return (
    <div aria-label={s.heatLabel} className="min-w-0">
      <Heatmap cells={cells} />
    </div>
  )
}
