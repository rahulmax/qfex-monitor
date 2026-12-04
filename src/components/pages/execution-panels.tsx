'use client'

import { Info } from 'lucide-react'
import { useMemo, useState, type CSSProperties } from 'react'
import { execution as t, venues } from '@/content/copy'
import type { ExecutionRow } from '@/data/types'
import { DASH, asOf as asOfText, bps, int, usd } from '@/lib/format'
import { VENUE_DOT } from '@/lib/series'
import { DotPlot } from '@/components/charts/dot-plot'
import { PairedBars } from '@/components/charts/paired'
import { Card, Grid } from '@/components/ui/card'
import { DataTable, type Column } from '@/components/ui/data-table'
import { Draw } from '@/components/ui/draw'
import { Kpi } from '@/components/ui/kpi'
import { Legend } from '@/components/ui/legend'
import { Segmented } from '@/components/ui/segmented'

type Pair = { symbol: string; qfex: ExecutionRow | null; xyz: ExecutionRow | null }

/** Order book only, or order book plus the taker fee read for the market. */
type Basis = 'book' | 'fee'
type Size = 'cost10kBps' | 'cost100kBps'
type Metric = 'spreadBps' | Size

const num = (v: number | null | undefined) => (v == null ? DASH : v.toFixed(v >= 100 ? 0 : 1))

/**
 * The cost of an order on the chosen basis. The snapshot stores cost with the
 * fee included, so the book-only figure takes the fee back out.
 */
function cost(row: ExecutionRow | null, size: Size, basis: Basis): number | null {
  const withFee = row?.[size]
  if (row == null || withFee == null) return null
  if (basis === 'fee') return withFee
  return row.takerFeeBps == null ? null : Math.max(0, withFee - row.takerFeeBps)
}

function median(values: (number | null)[]): number | null {
  const xs = values.filter((v): v is number => v != null).sort((a, b) => a - b)
  if (!xs.length) return null
  const mid = Math.floor(xs.length / 2)
  return xs.length % 2 ? xs[mid] : (xs[mid - 1] + xs[mid]) / 2
}

const bpsParts = (v: number | null) => (v == null ? DASH : { prefix: '', int: v.toFixed(1).split('.')[0], frac: `.${v.toFixed(1).split('.')[1]}`, unit: 'bps' })

/** The fee rates read for one venue, as "0.6 to 10 bps" or a single rate. */
function feeRange(rows: ExecutionRow[], venue: ExecutionRow['venue']) {
  const fees = rows.filter((r) => r.venue === venue && r.takerFeeBps != null).map((r) => r.takerFeeBps as number)
  if (!fees.length) return DASH
  const low = Math.min(...fees)
  const high = Math.max(...fees)
  const show = (v: number) => String(Number(v.toFixed(1)))
  return low === high ? t.basis.single.replace('{value}', show(low)) : t.basis.range.replace('{low}', show(low)).replace('{high}', show(high))
}

const LEGEND = [
  { key: 'qfex', label: venues.qfex.label, dot: VENUE_DOT.qfex },
  { key: 'xyz', label: venues.xyz.label, dot: VENUE_DOT.xyz },
]

/**
 * The whole execution page below its header. One control sets the cost basis,
 * and the figures, the chart and the count of cheaper tickers all follow it.
 */
export function ExecutionBoard({ rows, reads, asOf }: { rows: ExecutionRow[]; reads: number; asOf: string }) {
  const [basis, setBasis] = useState<Basis>('book')

  const pairs = useMemo<Pair[]>(
    () =>
      [...new Set(rows.map((r) => r.symbol))].map((symbol) => ({
        symbol,
        qfex: rows.find((r) => r.symbol === symbol && r.venue === 'qfex') ?? null,
        xyz: rows.find((r) => r.symbol === symbol && r.venue === 'xyz') ?? null,
      })),
    [rows],
  )

  const med = (venue: 'qfex' | 'xyz', size: Size) => median(pairs.map((p) => cost(p[venue], size, basis)))
  const spread = (venue: 'qfex' | 'xyz') => median(pairs.map((p) => p[venue]?.spreadBps ?? null))
  const tally = (size: Size) => {
    const both = pairs.map((p) => [cost(p.qfex, size, basis), cost(p.xyz, size, basis)]).filter((c): c is [number, number] => c[0] != null && c[1] != null)
    return { wins: both.filter(([q, x]) => q < x).length, n: both.length }
  }
  const small = tally('cost10kBps')
  const large = tally('cost100kBps')

  const versus = (v: number | null) => (
    <span className="flex items-center gap-2">
      <span aria-hidden="true" className={`size-2 rounded-full ${VENUE_DOT.xyz}`} />
      {t.venueNote.replace('{venue}', venues.xyz.label).replace('{value}', bps(v))}
    </span>
  )

  const depth = pairs
    .filter((p) => p.qfex?.depth10Bps != null || p.xyz?.depth10Bps != null)
    .sort((a, b) => (b.qfex?.depth10Bps ?? 0) - (a.qfex?.depth10Bps ?? 0))
    .slice(0, 10)
    .map((p) => ({ key: p.symbol, label: p.symbol, a: p.qfex?.depth10Bps ?? null, b: p.xyz?.depth10Bps ?? null, aText: usd(p.qfex?.depth10Bps), bText: usd(p.xyz?.depth10Bps) }))

  return (
    <Grid>
      <aside style={{ '--i': 1 } as CSSProperties} className="surface-well enter flex gap-3 rounded-lg p-4 md:col-span-12">
        <Info aria-hidden="true" className="text-accent-400 mt-0.5 size-4 shrink-0" />
        <p className="text-ink-2 max-w-3xl text-sm">
          <span className="text-ink font-medium">{t.note.title}. </span>
          {t.note.body.replace('{reads}', int(reads)).replace('{asOf}', asOfText(asOf))}
        </p>
      </aside>

      <div style={{ '--i': 2 } as CSSProperties} className="enter flex flex-col gap-3 md:col-span-12 lg:flex-row lg:items-center lg:gap-6">
        <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
          <p aria-hidden="true" className="text-ink-3 text-xs">
            {t.basis.label}
          </p>
          <Segmented
            label={t.basis.label}
            value={basis}
            onChange={setBasis}
            options={[
              { value: 'book', label: t.basis.book },
              { value: 'fee', label: t.basis.fee },
            ]}
          />
        </div>
        <p className="text-ink-3 max-w-2xl text-xs" aria-live="polite">
          {basis === 'book' ? t.basis.bookNote : t.basis.feeNote.replace('{qfex}', feeRange(rows, 'qfex')).replace('{xyz}', feeRange(rows, 'xyz'))}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 md:col-span-12 xl:grid-cols-4 xl:gap-6">
        <Kpi i={3} label={t.kpi.spread.label} hint={t.kpi.spread.note} value={bpsParts(spread('qfex'))} note={versus(spread('xyz'))} />
        <Kpi i={4} label={t.kpi.cost10k.label} hint={t.kpi.cost10k[basis]} value={bpsParts(med('qfex', 'cost10kBps'))} note={versus(med('xyz', 'cost10kBps'))} />
        <Kpi i={5} label={t.kpi.cost100k.label} hint={t.kpi.cost100k[basis]} value={bpsParts(med('qfex', 'cost100kBps'))} note={versus(med('xyz', 'cost100kBps'))} />
        <Kpi
          i={6}
          label={t.kpi.wins.label}
          hint={t.kpi.wins.note}
          value={int(small.wins)}
          note={
            <>
              {t.kpi.wins.of.replace('{n}', String(small.n))}
              <span className="mt-1 block">{t.kpi.wins.large.replace('{wins}', String(large.wins)).replace('{n}', String(large.n))}</span>
            </>
          }
        />
      </div>

      <CostDotsCard pairs={pairs} basis={basis} i={7} className="md:col-span-12 xl:col-span-7" />
      <Card title={t.depth.title} lede={t.depth.lede} i={8} className="md:col-span-12 xl:col-span-5" summary={<Legend items={LEGEND} />}>
        <Draw>
          <PairedBars rows={depth} ariaLabel={t.depth.title} a={{ label: venues.qfex.label }} b={{ label: venues.xyz.label }} />
        </Draw>
      </Card>

      <Card title={t.table.title} i={9} flush className="overflow-hidden md:col-span-12" bodyClassName="mt-4">
        <ExecutionTable rows={rows} />
      </Card>
    </Grid>
  )
}

/** Cost per ticker on both venues, as dumbbells on one basis-point scale. */
function CostDotsCard({ pairs, basis, i, className }: { pairs: Pair[]; basis: Basis; i?: number; className?: string }) {
  const [metric, setMetric] = useState<Metric>('cost10kBps')
  const { rows, max, ticks, off } = useMemo(() => {
    const read = (row: ExecutionRow | null) => (metric === 'spreadBps' ? (row?.spreadBps ?? null) : cost(row, metric, basis))
    const list = pairs
      .map((p) => ({ key: p.symbol, label: p.symbol, a: read(p.qfex), b: read(p.xyz) }))
      .filter((r) => r.a != null || r.b != null)
      .sort((x, y) => (x.a ?? Infinity) - (y.a ?? Infinity))
      .map((r) => ({ ...r, aText: num(r.a), bText: num(r.b) }))
    // One thin book can cost many times the rest. Scale to the next reading and pin the outlier to the edge.
    const sorted = list.flatMap((r) => [r.a, r.b]).filter((v): v is number => v != null).sort((x, y) => y - x)
    const top = Math.max(sorted.length > 1 && sorted[0] > sorted[1] * 2.5 ? sorted[1] : (sorted[0] ?? 0), 1)
    const step = [1, 2, 5, 10, 20, 50, 100].find((s) => top / s <= 5) ?? 200
    const limit = Math.ceil(top / step) * step
    return {
      rows: list,
      off: sorted[0] > limit,
      max: limit,
      ticks: Array.from({ length: Math.round(limit / step) + 1 }, (_, k) => ({ at: k * step, label: k === Math.round(limit / step) ? bps(k * step, 0) : String(k * step) })),
    }
  }, [pairs, metric, basis])

  return (
    <Card
      title={t.dots.title}
      lede={t.dots.lede}
      footnote={`${metric === 'spreadBps' ? t.dots.footnote.spread : t.dots.footnote[basis]}${off ? ` ${t.dots.off}` : ''}`}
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
      <Draw>
        <DotPlot rows={rows} max={max} ticks={ticks} ariaLabel={t.dots.title} a={{ label: venues.qfex.label }} b={{ label: venues.xyz.label }} />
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
    { key: 'book10k', header: c.book10k, hint: h.book, align: 'right', firstDir: 'asc', sort: (r) => cost(r, 'cost10kBps', 'book'), cell: (r) => bps(cost(r, 'cost10kBps', 'book')) },
    { key: 'book100k', header: c.book100k, hint: h.book, align: 'right', firstDir: 'asc', sort: (r) => cost(r, 'cost100kBps', 'book'), cell: (r) => bps(cost(r, 'cost100kBps', 'book')) },
    { key: 'fee', header: c.fee, hint: h.fee, align: 'right', firstDir: 'asc', sort: (r) => r.takerFeeBps, cell: (r) => muted(bps(r.takerFeeBps)) },
    { key: 'total10k', header: c.total10k, hint: h.total, align: 'right', firstDir: 'asc', sort: (r) => r.cost10kBps, cell: (r) => muted(bps(r.cost10kBps)) },
    { key: 'total100k', header: c.total100k, hint: h.total, align: 'right', firstDir: 'asc', sort: (r) => r.cost100kBps, cell: (r) => muted(bps(r.cost100kBps)) },
    { key: 'depth', header: c.depth, align: 'right', sort: (r) => r.depth10Bps, cell: (r) => usd(r.depth10Bps) },
  ]
  return <DataTable caption={t.table.title} columns={columns} rows={rows} rowKey={(r) => `${r.symbol}-${r.venue}`} initialSort={{ key: 'symbol', dir: 'asc' }} />
}
