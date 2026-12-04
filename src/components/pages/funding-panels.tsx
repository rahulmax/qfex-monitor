'use client'

import { classes, funding as t } from '@/content/copy'
import type { Funding, Market } from '@/data/types'
import { pct, usd } from '@/lib/format'
import { CLASS_DOT } from '@/lib/series'
import { Histogram, type Bin } from '@/components/charts/histogram'
import { DataTable, type Column } from '@/components/ui/data-table'
import { Draw } from '@/components/ui/draw'

type Bucket = Funding['buckets'][number]

/** A bucket whose two ends are the same holds one value: here, a rate of exactly zero. */
const isPoint = (b: Bucket) => b.from === b.to

function bandLong(b: Bucket) {
  if (isPoint(b)) return t.hist.band.zero.replace('{at}', pct(b.from, 0))
  if (b.from < -1e5) return t.hist.band.below.replace('{to}', pct(b.to, 0))
  if (b.to > 1e5) return t.hist.band.above.replace('{from}', pct(b.from, 0))
  // The band that starts at zero leaves zero itself to the bucket beside it.
  const text = b.from === 0 ? t.hist.band.fromZero : t.hist.band.between
  return text.replace('{from}', pct(b.from, 0)).replace('{to}', pct(b.to, 0))
}

/** How many markets sit in each band of funding. Shorts pay below zero (coral), longs pay above it (accent), and zero is neither (grey). */
export function FundingHistogram({ buckets }: { buckets: Funding['buckets'] }) {
  const bins: Bin[] = buckets.map((b) => ({
    key: b.label,
    count: b.count,
    tone: isPoint(b) ? 'steel' : b.from < 0 ? 'coral' : 'accent',
    label: bandLong(b),
    tick: isPoint(b) ? pct(b.from, 0) : undefined,
  }))
  // An edge next to the zero bar would repeat its label, so it stays bare.
  const edges = buckets
    .slice(0, -1)
    .map((b, k) => (isPoint(b) || isPoint(buckets[k + 1]) ? '' : pct(b.to, 0, b.to !== 0)))
  return (
    <Draw className="xl:flex xl:flex-1 xl:flex-col">
      <Histogram
        fill
        bins={bins}
        edges={edges}
        ariaLabel={`${t.hist.title}. ${bins.map((b) => `${b.label}: ${b.count}`).join(', ')}.`}
      />
      <p className="text-ink-3 mt-3 text-center text-xs">{t.hist.axis}</p>
    </Draw>
  )
}

/** A short ranked table of markets by funding. */
export function FundingTable({ caption, rows }: { caption: string; rows: Market[] }) {
  const columns: Column<Market>[] = [
    {
      key: 'market',
      header: t.cols.market,
      w: 132,
      cell: (m) => (
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${CLASS_DOT[m.class]}`} />
          <span className="text-ink font-semibold">{m.symbol}</span>
          <span className="sr-only">{classes[m.class].label}</span>
        </span>
      ),
    },
    {
      key: 'funding',
      header: t.cols.funding,
      align: 'right',
      w: 96,
      cell: (m) => <span className="text-ink font-medium">{pct(m.fundingApr, 1, true)}</span>,
    },
    { key: 'oi', header: t.cols.oi, align: 'right', w: 112, cell: (m) => usd(m.oi) },
  ]
  return (
    <DataTable
      caption={caption}
      columns={columns}
      rows={rows}
      rowKey={(m) => m.ticker}
      sticky={false}
      dense
    />
  )
}
