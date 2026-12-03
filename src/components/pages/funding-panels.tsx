'use client'

import { classes, funding as t } from '@/content/copy'
import type { Funding, Market } from '@/data/types'
import { pct, usd } from '@/lib/format'
import { CLASS_DOT } from '@/lib/series'
import { Histogram, type Bin } from '@/components/charts/histogram'
import { DataTable, type Column } from '@/components/ui/data-table'
import { Draw } from '@/components/ui/draw'

function bandLong(b: Funding['buckets'][number]) {
  if (b.from < -1e5) return t.hist.band.below.replace('{to}', pct(b.to, 0))
  if (b.to > 1e5) return t.hist.band.above.replace('{from}', pct(b.from, 0))
  return t.hist.band.between.replace('{from}', pct(b.from, 0)).replace('{to}', pct(b.to, 0))
}

/** How many markets sit in each band of funding. Bands below zero wear the second colour: shorts pay there. */
export function FundingHistogram({ buckets }: { buckets: Funding['buckets'] }) {
  const bins: Bin[] = buckets.map((b) => ({ key: b.label, count: b.count, tone: b.from < 0 ? 'peri' : 'accent', label: bandLong(b) }))
  const edges = buckets.slice(0, -1).map((b) => pct(b.to, 0, b.to !== 0))
  return (
    <Draw>
      <Histogram bins={bins} edges={edges} ariaLabel={`${t.hist.title}. ${bins.map((b) => `${b.label}: ${b.count}`).join(', ')}.`} />
      <p className="text-ink-3 mt-3 text-center text-2xs">{t.hist.axis}</p>
    </Draw>
  )
}

/** A short ranked table of markets by funding. */
export function FundingTable({ caption, rows }: { caption: string; rows: Market[] }) {
  const columns: Column<Market>[] = [
    {
      key: 'market',
      header: t.cols.market,
      cell: (m) => (
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${CLASS_DOT[m.class]}`} />
          <span className="text-ink font-semibold">{m.symbol}</span>
          <span className="sr-only">{classes[m.class].label}</span>
        </span>
      ),
    },
    { key: 'funding', header: t.cols.funding, align: 'right', cell: (m) => <span className="text-ink font-medium">{pct(m.fundingApr, 1, true)}</span> },
    // Per day is the same rate divided by 365, so it is the column a phone can do without.
    { key: 'daily', header: t.cols.daily, align: 'right', className: 'max-sm:hidden', cell: (m) => <span className="text-ink-2">{pct(m.fundingApr == null ? null : m.fundingApr / 365, 3, true)}</span> },
    { key: 'oi', header: t.cols.oi, align: 'right', cell: (m) => usd(m.oi) },
  ]
  return <DataTable caption={caption} columns={columns} rows={rows} rowKey={(m) => m.ticker} dense />
}
