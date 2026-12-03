'use client'

import { useMemo, useState } from 'react'
import { empty, traders as t } from '@/content/copy'
import type { Trader } from '@/data/types'
import { DASH, int, pct, usd } from '@/lib/format'
import { cn } from '@/lib/cn'
import { CategoryBars } from '@/components/charts/category-bars'
import { Card } from '@/components/ui/card'
import { SearchInput } from '@/components/ui/controls'
import { DataTable, type Column } from '@/components/ui/data-table'
import { Button, Empty } from '@/components/ui/empty'

/** Profit and loss for every listed account, in rank order. Losses are a second series. */
export function PnlByRank({ rows }: { rows: Trader[] }) {
  const data = rows.map((r) => ({ rank: String(r.rank), profit: r.pnl >= 0 ? r.pnl : null, loss: r.pnl < 0 ? r.pnl : null }))
  return (
    <CategoryBars
      rows={data}
      index="rank"
      series={[
        { key: 'profit', label: t.dist.series.profit, color: 'accent' },
        { key: 'loss', label: t.dist.series.loss, color: 'down' },
      ]}
      format="usd"
      stacked
      height="lg"
      yAxisWidth={60}
      ariaLabel={t.dist.title}
      tipTitle={(label) => t.dist.tip.replace('{rank}', label)}
    />
  )
}

function Signed({ value, text }: { value: number | null; text: string }) {
  if (value == null) return <span className="text-ink-4">{DASH}</span>
  return <span className={cn('font-medium', value > 0 ? 'text-up' : value < 0 ? 'text-down' : 'text-ink-2')}>{text}</span>
}

/** The leaderboard, sortable, with a name search. */
export function Leaderboard({ rows, i, className }: { rows: Trader[]; i?: number; className?: string }) {
  const [query, setQuery] = useState('')
  const c = t.table.cols
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? rows.filter((r) => (r.name ?? '').toLowerCase().includes(q)) : rows
  }, [rows, query])

  const columns: Column<Trader>[] = [
    { key: 'rank', header: c.rank, firstDir: 'asc', sort: (r) => r.rank, cell: (r) => <span className="num text-ink-3">{int(r.rank)}</span>, className: 'w-16' },
    {
      key: 'name',
      header: c.name,
      sort: (r) => r.name,
      cell: (r) => (r.name ? <span className="text-ink font-medium">{r.name}</span> : <span className="text-ink-3">{t.table.anonymous}</span>),
    },
    { key: 'pnl', header: c.pnl, align: 'right', sort: (r) => r.pnl, cell: (r) => <Signed value={r.pnl} text={usd(r.pnl, true)} /> },
    { key: 'ret', header: c.ret, hint: t.table.hints.ret, align: 'right', sort: (r) => r.returnPct, cell: (r) => <span className="text-ink-2">{pct(r.returnPct, 1, true)}</span> },
    { key: 'start', header: c.start, align: 'right', sort: (r) => r.startEquity, cell: (r) => <span className="text-ink-2">{usd(r.startEquity)}</span> },
    { key: 'equity', header: c.equity, align: 'right', sort: (r) => r.endEquity, cell: (r) => usd(r.endEquity) },
  ]

  return (
    <Card
      title={t.table.title}
      lede={t.table.count.replace('{n}', String(visible.length)).replace('{total}', String(rows.length))}
      actions={<SearchInput label={t.table.search} placeholder={t.table.searchPlaceholder} value={query} onChange={setQuery} className="w-full sm:w-64" />}
      i={i}
      flush
      className={className}
      bodyClassName="mt-4"
    >
      <DataTable
        caption={t.table.title}
        columns={columns}
        rows={visible}
        rowKey={(r) => String(r.rank)}
        initialSort={{ key: 'rank', dir: 'asc' }}
        scroll
        empty={<Empty title={empty.table.title} body={empty.table.body} action={<Button onClick={() => setQuery('')}>{empty.table.action}</Button>} />}
      />
    </Card>
  )
}
