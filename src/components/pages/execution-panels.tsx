'use client'

import { ChevronDown } from 'lucide-react'
import { type ReactNode, useMemo, useState } from 'react'
import { common, compare, execution as t, venues } from '@/content/copy'
import type { Execution, ExecutionRow } from '@/data/types'
import { DASH, asOf as asOfText, bps, int, pct, usd } from '@/lib/format'
import { VENUE_DOT } from '@/lib/series'
import { DotPlot } from '@/components/charts/dot-plot'
import { PairedBars } from '@/components/charts/paired'
import { SessionBadge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { DataTable, type Column } from '@/components/ui/data-table'
import { Draw } from '@/components/ui/draw'
import { Button } from '@/components/ui/empty'
import { Kpi } from '@/components/ui/kpi'
import { Legend } from '@/components/ui/legend'
import { SectionHead } from '@/components/ui/section-head'
import { Segmented } from '@/components/ui/segmented'
import { cn } from '@/lib/cn'

type Pair = { symbol: string; qfex: ExecutionRow | null; xyz: ExecutionRow | null }

/** Order book only, or order book plus the taker fee read for the market. */
type Basis = 'book' | 'fee'
type Size = 'cost10kBps' | 'cost100kBps'
type Metric = 'spreadBps' | Size

const DEPTH_ROWS = 6
const SESSION_RANK = { open: 0, extended: 1, overnight: 2, weekend: 3, holiday: 4 } as const

const num = (v: number | null | undefined) => (v == null ? DASH : v.toFixed(v >= 100 ? 0 : 1))
export const atLeast = (text: string, bound: boolean) =>
  bound && text !== DASH ? common.atLeast.replace('{value}', text) : text

/**
 * The cost of an order on the chosen basis. The snapshot stores cost with the
 * fee included, so the book-only figure takes the fee back out.
 */
export function cost(row: ExecutionRow | null, size: Size, basis: Basis): number | null {
  const withFee = row?.[size]
  if (row == null || withFee == null) return null
  if (basis === 'fee') return withFee
  return row.takerFeeBps == null ? null : Math.max(0, withFee - row.takerFeeBps)
}

/** An order that ran past the visible book: its cost is a floor. */
const bounded = (row: ExecutionRow | null, size: Size) =>
  !!(size === 'cost100kBps' ? row?.cost100kLowerBound : row?.cost10kLowerBound)

/**
 * A median of costs where some are floors. The median is itself a floor when a
 * floor reading sits at or below the middle: its real cost can only be higher,
 * and that can only pull the middle up. A floor above the middle changes nothing.
 */
export function medianCost(readings: { value: number | null; floor: boolean }[]): {
  value: number | null
  floor: boolean
} {
  const xs = readings
    .filter((r): r is { value: number; floor: boolean } => r.value != null)
    .sort((a, b) => a.value - b.value)
  if (!xs.length) return { value: null, floor: false }
  const mid = Math.floor(xs.length / 2)
  return {
    value: xs.length % 2 ? xs[mid].value : (xs[mid - 1].value + xs[mid].value) / 2,
    floor: xs.some((x, k) => x.floor && k <= mid),
  }
}

export function median(values: (number | null)[]): number | null {
  const xs = values.filter((v): v is number => v != null).sort((a, b) => a - b)
  if (!xs.length) return null
  const mid = Math.floor(xs.length / 2)
  return xs.length % 2 ? xs[mid] : (xs[mid - 1] + xs[mid]) / 2
}

const LEGEND = [
  { key: 'qfex', label: venues.qfex.label, dot: VENUE_DOT.qfex },
  { key: 'xyz', label: venues.xyz.label, dot: VENUE_DOT.xyz },
]

/**
 * Execution on QFEX and trade.xyz. The heading says when and how the books
 * were read; one control sets the cost basis, and the figures, the chart and
 * the count of cheaper tickers all follow it.
 */
export function ExecutionSection({
  data,
  marks,
  i = 0,
}: {
  data: Execution
  /** Marks for the four tiles and the depth card, drawn by the page: this file runs in the browser. */
  marks?: Partial<Record<'spread' | 'cost10k' | 'cost100k' | 'wins' | 'depth', ReactNode>>
  i?: number
}) {
  const { rows } = data
  const [basis, setBasis] = useState<Basis>('book')
  const [open, setOpen] = useState(false)

  const pairs = useMemo<Pair[]>(
    () =>
      [...new Set(rows.map((r) => r.symbol))].map((symbol) => ({
        symbol,
        qfex: rows.find((r) => r.symbol === symbol && r.venue === 'qfex') ?? null,
        xyz: rows.find((r) => r.symbol === symbol && r.venue === 'xyz') ?? null,
      })),
    [rows],
  )

  const med = (venue: 'qfex' | 'xyz', size: Size) => {
    const m = medianCost(
      pairs.map((p) => ({ value: cost(p[venue], size, basis), floor: bounded(p[venue], size) })),
    )
    return atLeast(bps(m.value), m.floor)
  }
  const spread = (venue: 'qfex' | 'xyz') => bps(median(pairs.map((p) => p[venue]?.spreadBps ?? null)))
  // A floor can't be compared: the real cost may sit on either side of the other venue's.
  const tally = (size: Size) => {
    const both = pairs
      .filter((p) => !bounded(p.qfex, size) && !bounded(p.xyz, size))
      .map((p) => ({ symbol: p.symbol, q: cost(p.qfex, size, basis), x: cost(p.xyz, size, basis) }))
      .filter((c): c is { symbol: string; q: number; x: number } => c.q != null && c.x != null)
    const qfex = both.filter((p) => p.q < p.x).map((p) => p.symbol)
    const xyz = both.filter((p) => p.q > p.x).map((p) => p.symbol)
    const even = both.filter((p) => p.q === p.x).map((p) => p.symbol)
    return { wins: qfex.length, n: both.length, qfex, xyz, even }
  }
  const small = tally('cost10kBps')
  const large = tally('cost100kBps')

  const versus = (value: string) => (
    <span className="flex items-center gap-2">
      <span aria-hidden="true" className={`size-2 rounded-full ${VENUE_DOT.xyz}`} />
      {t.venueNote.replace('{venue}', venues.xyz.label).replace('{value}', value)}
    </span>
  )

  const deep = pairs
    .filter((p) => p.qfex?.depth10Bps != null || p.xyz?.depth10Bps != null)
    .sort((a, b) => (b.qfex?.depth10Bps ?? 0) - (a.qfex?.depth10Bps ?? 0))
  const depth = deep.slice(0, DEPTH_ROWS).map((p) => ({
    key: p.symbol,
    label: p.symbol,
    a: p.qfex?.depth10Bps ?? null,
    b: p.xyz?.depth10Bps ?? null,
    aText: atLeast(usd(p.qfex?.depth10Bps), !!p.qfex?.depthLowerBound),
    bText: atLeast(usd(p.xyz?.depth10Bps), !!p.xyz?.depthLowerBound),
  }))
  const depthBound = depth.some((r) => r.aText !== usd(r.a) || r.bText !== usd(r.b))

  const seconds = data.readGapMs / 1000
  const sample = t.sample
    .replace('{n}', String(pairs.length))
    .replace('{reads}', int(data.reads))
    .replace(
      '{gap}',
      seconds === 1 ? t.gap.one : t.gap.many.replace('{n}', String(Number(seconds.toFixed(1)))),
    )
    .replace('{asOf}', asOfText(data.asOf))
    .replace('{closed}', pct(data.closedAtSampleShare == null ? null : data.closedAtSampleShare * 100, 0))

  return (
    <>
      <SectionHead
        i={i}
        id="execution"
        title={compare.section.execution}
        note={sample}
        actions={
          <Segmented
            label={t.basis.label}
            value={basis}
            onChange={setBasis}
            options={[
              { value: 'book', label: t.basis.book },
              { value: 'fee', label: t.basis.fee },
            ]}
          />
        }
      />

      <div className="grid grid-cols-2 gap-4 md:col-span-12 xl:grid-cols-4 xl:gap-6">
        <Kpi
          i={i + 1}
          pictogram={marks?.spread}
          label={t.kpi.spread.label}
          hint={t.kpi.spread.note.replace('{n}', String(pairs.length))}
          value={spread('qfex')}
          note={versus(spread('xyz'))}
        />
        <Kpi
          i={i + 2}
          pictogram={marks?.cost10k}
          label={t.kpi.cost10k.label}
          hint={t.kpi.cost10k[basis]}
          value={med('qfex', 'cost10kBps')}
          note={versus(med('xyz', 'cost10kBps'))}
        />
        <Kpi
          i={i + 3}
          pictogram={marks?.cost100k}
          label={t.kpi.cost100k.label}
          hint={t.kpi.cost100k[basis]}
          value={med('qfex', 'cost100kBps')}
          note={versus(med('xyz', 'cost100kBps'))}
        />
        <Kpi
          i={i + 4}
          pictogram={marks?.wins}
          label={t.kpi.wins.label}
          hint={t.kpi.wins.note}
          value={t.kpi.wins.value.replace('{wins}', int(small.wins)).replace('{n}', int(small.n))}
          note={t.kpi.wins.large.replace('{wins}', int(large.wins)).replace('{n}', int(large.n))}
        >
          {/* Which tickers, not only how many: one line per venue, each led by the venue's dot. */}
          <dl className="flex flex-col gap-2 text-xs">
            {(['qfex', 'xyz'] as const).map((venue) =>
              small[venue].length ? (
                <div key={venue} className="flex flex-col gap-0.5">
                  <dt className="text-ink-3 flex items-center gap-2">
                    <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full', VENUE_DOT[venue])} />
                    {t.kpi.wins.venue.replace('{venue}', venues[venue].label)}
                  </dt>
                  <dd className="text-ink-2 pl-4 font-medium text-pretty">{small[venue].join(', ')}</dd>
                </div>
              ) : null,
            )}
            {small.even.length ? <p className="text-ink-3">{t.kpi.wins.even.replace('{list}', small.even.join(', '))}</p> : null}
          </dl>
        </Kpi>
      </div>
      <p
        className="text-ink-3 -mt-1 max-w-4xl text-xs text-pretty md:col-span-12 xl:-mt-3"
        aria-live="polite"
      >
        {basis === 'book' ? t.basis.bookNote : t.basis.feeNote}
      </p>

      <Card
        nested
        title={t.depth.title}
        lede={t.depth.lede}
        footnote={`${t.depth.shown.replace('{n}', String(depth.length)).replace('{total}', String(deep.length))}${depthBound ? ` ${t.depth.bound}` : ''}`}
        pictogram={marks?.depth}
        i={i + 5}
        className="md:col-span-12 xl:col-span-5"
      >
        <Draw className="flex flex-1 flex-col">
          <PairedBars
            rows={depth}
            ariaLabel={t.depth.title}
            a={{ label: venues.qfex.label }}
            b={{ label: venues.xyz.label }}
            className="flex-1 justify-between"
          />
        </Draw>
      </Card>
      <CostDotsCard pairs={pairs} basis={basis} i={i + 6} className="md:col-span-12 xl:col-span-7" />

      <Card
        nested
        title={t.table.title}
        lede={t.table.lede.replace('{n}', String(pairs.length))}
        i={i + 7}
        flush
        className="md:col-span-12"
        bodyClassName={open ? 'mt-4' : 'mt-0 pb-4 sm:pb-6'}
        actions={
          <Button onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="execution-table">
            {open ? common.table.hide : common.table.show}
            <ChevronDown
              aria-hidden="true"
              className={cn('size-4 transition-transform duration-200', open && 'rotate-180')}
            />
          </Button>
        }
      >
        <div id="execution-table">{open ? <ExecutionTable rows={rows} /> : null}</div>
      </Card>
    </>
  )
}

/** Cost per ticker on both venues, as dumbbells on one basis-point scale. */
function CostDotsCard({
  pairs,
  basis,
  i,
  className,
}: {
  pairs: Pair[]
  basis: Basis
  i?: number
  className?: string
}) {
  const [metric, setMetric] = useState<Metric>('cost10kBps')
  const { rows, max, ticks, off, floor } = useMemo(() => {
    const read = (row: ExecutionRow | null) =>
      metric === 'spreadBps' ? (row?.spreadBps ?? null) : cost(row, metric, basis)
    const flag = (row: ExecutionRow | null) => metric !== 'spreadBps' && bounded(row, metric)
    const list = pairs
      .map((p) => ({
        key: p.symbol,
        label: p.symbol,
        a: read(p.qfex),
        b: read(p.xyz),
        aBound: flag(p.qfex),
        bBound: flag(p.xyz),
      }))
      .filter((r) => r.a != null || r.b != null)
      .sort((x, y) => (x.a ?? Infinity) - (y.a ?? Infinity))
      .map((r) => ({ ...r, aText: atLeast(num(r.a), r.aBound), bText: atLeast(num(r.b), r.bBound) }))
    // One thin book can cost many times the rest. Scale to the next reading and pin the outlier to the edge.
    const sorted = list
      .flatMap((r) => [r.a, r.b])
      .filter((v): v is number => v != null)
      .sort((x, y) => y - x)
    const top = Math.max(sorted.length > 1 && sorted[0] > sorted[1] * 2 ? sorted[1] : (sorted[0] ?? 0), 1)
    const step = [1, 2, 5, 10, 20, 50, 100].find((s) => top / s <= 5) ?? 200
    const limit = Math.ceil(top / step) * step
    return {
      rows: list,
      off: sorted[0] > limit,
      floor: list.some((r) => r.aBound || r.bBound),
      max: limit,
      ticks: Array.from({ length: Math.round(limit / step) + 1 }, (_, k) => ({
        at: k * step,
        label: k === Math.round(limit / step) ? bps(k * step, 0) : String(k * step),
      })),
    }
  }, [pairs, metric, basis])

  return (
    <Card
      nested
      title={t.dots.title}
      lede={t.dots.lede}
      footnote={[off ? t.dots.off : null, floor ? t.dots.bound : null].filter(Boolean).join(' ') || undefined}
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
      summary={<Legend items={LEGEND} />}
    >
      {/* Drawn in once. Changing the measure or the basis moves the dots at once, with no replay. */}
      <Draw className="flex flex-1 flex-col justify-center">
        <DotPlot
          rows={rows}
          max={max}
          ticks={ticks}
          ariaLabel={t.dots.title}
          a={{ label: venues.qfex.label }}
          b={{ label: venues.xyz.label }}
        />
      </Draw>
    </Card>
  )
}

/** Every reading, sortable. Book cost, fee and the two together sit side by side, whatever basis is selected above. */
function ExecutionTable({ rows }: { rows: ExecutionRow[] }) {
  const c = t.table.cols
  const h = t.table.hints
  const muted = (text: string) => <span className="text-ink-2">{text}</span>
  const columns: Column<ExecutionRow>[] = [
    {
      key: 'symbol',
      header: c.symbol,
      w: 112,
      sort: (r) => r.symbol,
      cell: (r) => <span className="text-ink font-semibold">{r.symbol}</span>,
    },
    {
      key: 'venue',
      header: c.venue,
      w: 120,
      sort: (r) => r.venue,
      cell: (r) => (
        <span className="text-ink-2 inline-flex items-center gap-2">
          <span aria-hidden="true" className={`size-2 rounded-full ${VENUE_DOT[r.venue]}`} />
          {venues[r.venue].label}
        </span>
      ),
    },
    {
      key: 'session',
      header: c.session,
      hint: h.session,
      w: 120,
      sort: (r) => (r.session ? SESSION_RANK[r.session] : null),
      cell: (r) => <SessionBadge session={r.session} />,
    },
    {
      key: 'spread',
      header: c.spread,
      align: 'right',
      w: 96,
      firstDir: 'asc',
      sort: (r) => r.spreadBps,
      cell: (r) => bps(r.spreadBps),
    },
    {
      key: 'book10k',
      header: c.book10k,
      hint: h.book,
      align: 'right',
      w: 136,
      firstDir: 'asc',
      sort: (r) => cost(r, 'cost10kBps', 'book'),
      cell: (r) => atLeast(bps(cost(r, 'cost10kBps', 'book')), bounded(r, 'cost10kBps')),
    },
    {
      key: 'book100k',
      header: c.book100k,
      hint: h.book,
      align: 'right',
      w: 144,
      firstDir: 'asc',
      sort: (r) => cost(r, 'cost100kBps', 'book'),
      cell: (r) => atLeast(bps(cost(r, 'cost100kBps', 'book')), bounded(r, 'cost100kBps')),
    },
    {
      key: 'fee',
      header: c.fee,
      hint: h.fee,
      align: 'right',
      w: 104,
      firstDir: 'asc',
      sort: (r) => r.takerFeeBps,
      cell: (r) => muted(bps(r.takerFeeBps)),
    },
    {
      key: 'total10k',
      header: c.total10k,
      hint: h.total,
      align: 'right',
      w: 128,
      firstDir: 'asc',
      sort: (r) => r.cost10kBps,
      cell: (r) => muted(atLeast(bps(r.cost10kBps), bounded(r, 'cost10kBps'))),
    },
    {
      key: 'total100k',
      header: c.total100k,
      hint: h.total,
      align: 'right',
      w: 136,
      firstDir: 'asc',
      sort: (r) => r.cost100kBps,
      cell: (r) => muted(atLeast(bps(r.cost100kBps), bounded(r, 'cost100kBps'))),
    },
    {
      key: 'depth',
      header: c.depth,
      align: 'right',
      w: 128,
      sort: (r) => r.depth10Bps,
      cell: (r) => atLeast(usd(r.depth10Bps), r.depthLowerBound),
    },
  ]
  return (
    <DataTable
      caption={t.table.title}
      columns={columns}
      rows={rows}
      rowKey={(r) => `${r.symbol}-${r.venue}`}
      initialSort={{ key: 'symbol', dir: 'asc' }}
    />
  )
}
