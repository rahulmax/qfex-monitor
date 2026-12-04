'use client'

import { useMemo, useState } from 'react'
import { classes, empty, markets as t } from '@/content/copy'
import type { AssetClass, Market } from '@/data/types'
import { DASH, pct, price, usd } from '@/lib/format'
import { CLASS_DOT, CLASS_ORDER } from '@/lib/series'
import { Spark } from '@/components/charts/spark'
import { SessionBadge } from '@/components/ui/badge'
import { Chips, SearchInput } from '@/components/ui/controls'
import { DataTable, type Column } from '@/components/ui/data-table'
import { Delta } from '@/components/ui/delta'
import { Button, Empty } from '@/components/ui/empty'

type Filter = 'all' | AssetClass

const SESSION_RANK = { open: 0, extended: 1, overnight: 2, weekend: 3, holiday: 4 } as const

/** Every market, sortable by any column, filtered by class and by symbol. */
export function MarketsTable({ markets }: { markets: Market[] }) {
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const maxVol = useMemo(() => Math.max(...markets.map((m) => m.vol24h), 0), [markets])

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return markets.filter((m) => (filter === 'all' || m.class === filter) && (!q || m.symbol.toLowerCase().includes(q) || m.ticker.toLowerCase().includes(q)))
  }, [markets, filter, query])

  const columns: Column<Market>[] = [
    {
      key: 'market',
      header: t.table.cols.market,
      sort: (m) => m.symbol,
      cell: (m) => (
        <span className="flex items-center gap-2">
          <span aria-hidden="true" title={classes[m.class].label} className={`size-2 shrink-0 rounded-full ${CLASS_DOT[m.class]}`} />
          <span className="text-ink font-semibold">{m.symbol}</span>
          <span className="sr-only">{classes[m.class].label}</span>
          {m.quote !== 'USD' ? <span className="text-ink-3 text-xs">{m.quote}</span> : null}
        </span>
      ),
    },
    {
      key: 'volume',
      header: t.table.cols.volume,
      align: 'right',
      sort: (m) => m.vol24h,
      cell: (m) => (
        <span className="inline-flex items-center gap-3">
          <span aria-hidden="true" className="bg-grey-750 hidden h-1 w-12 rounded-xs sm:flex">
            <span className="bg-accent-400/40 border-accent-400 h-full rounded-xs border-r-2" style={{ width: `${maxVol ? Math.max(4, (m.vol24h / maxVol) * 100) : 0}%` }} />
          </span>
          <span className="w-14 font-medium">{usd(m.vol24h)}</span>
        </span>
      ),
    },
    { key: 'oi', header: t.table.cols.oi, hint: t.table.hints.oi, align: 'right', sort: (m) => m.oi, cell: (m) => usd(m.oi) },
    { key: 'price', header: t.table.cols.price, align: 'right', sort: (m) => m.price, cell: (m) => price(m.price, m.quote) },
    {
      key: 'change',
      header: t.table.cols.change,
      align: 'right',
      sort: (m) => m.change24h,
      cell: (m) => (m.change24h == null ? <span className="text-ink-4">{DASH}</span> : <Delta value={m.change24h} digits={2} variant="plain" className="text-sm" />),
    },
    {
      key: 'funding',
      header: t.table.cols.funding,
      hint: t.table.hints.funding,
      align: 'right',
      sort: (m) => m.fundingApr,
      cell: (m) => (m.fundingApr == null ? <span className="text-ink-3 text-xs">{t.table.fundingPaused}</span> : pct(m.fundingApr, 1, true)),
    },
    {
      key: 'leverage',
      header: t.table.cols.leverage,
      align: 'right',
      sort: (m) => m.maxLeverage,
      cell: (m) => (m.maxLeverage == null ? <span className="text-ink-4">{DASH}</span> : <span className="text-ink-2">{t.table.leverage.replace('{n}', String(m.maxLeverage))}</span>),
    },
    {
      key: 'session',
      header: t.table.cols.session,
      hint: t.table.hints.session,
      sort: (m) => (m.sessionNow ? SESSION_RANK[m.sessionNow] : null),
      cell: (m) => <SessionBadge session={m.sessionNow} />,
    },
    {
      key: 'spark',
      header: t.table.cols.spark,
      align: 'right',
      cell: (m) => <Spark values={m.vol30d} label={`${m.symbol}: ${t.table.cols.spark}`} className="ml-auto" />,
    },
  ]

  const reset = () => {
    setFilter('all')
    setQuery('')
  }

  return (
    <>
      <div className="flex flex-col gap-4 p-4 sm:p-6 2xl:flex-row 2xl:items-center 2xl:justify-between">
        <Chips
          label={t.table.filterLabel}
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all' as Filter, label: t.table.all, count: markets.length },
            ...CLASS_ORDER.map((c) => ({ value: c as Filter, label: classes[c].label, dot: CLASS_DOT[c], count: markets.filter((m) => m.class === c).length })).filter((o) => o.count > 0),
          ]}
        />
        <div className="order-first flex items-center justify-between gap-4 2xl:order-none">
          <SearchInput label={t.table.search} placeholder={t.table.searchPlaceholder} value={query} onChange={setQuery} className="w-full sm:w-64 2xl:order-2" />
          <p className="num text-ink-3 hidden text-xs whitespace-nowrap sm:block" aria-live="polite">
            {t.table.count.replace('{n}', String(rows.length)).replace('{total}', String(markets.length))}
          </p>
        </div>
      </div>
      <DataTable
        caption={t.table.title}
        columns={columns}
        rows={rows}
        rowKey={(m) => m.ticker}
        initialSort={{ key: 'volume', dir: 'desc' }}
        scroll
        empty={<Empty title={empty.table.title} body={empty.table.body} action={<Button onClick={reset}>{empty.table.action}</Button>} />}
      />
    </>
  )
}
