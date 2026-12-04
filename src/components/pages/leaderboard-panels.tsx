'use client'

import { useMemo, useState } from 'react'
import { common, traders as t } from '@/content/copy'
import type { Trader } from '@/data/types'
import { DASH, int, pct, usd } from '@/lib/format'
import { cn } from '@/lib/cn'
import { CategoryBars } from '@/components/charts/category-bars'
import { Card } from '@/components/ui/card'
import { SearchInput } from '@/components/ui/controls'
import { DataTable, type Column } from '@/components/ui/data-table'
import { Button, Empty } from '@/components/ui/empty'

/**
 * Profit and loss for every listed account, in rank order. Losses are a second
 * series. When the top account earned several times the next one, it is left
 * off and named above the chart, so the other bars keep a readable scale.
 */
export function PnlByRank({ rows }: { rows: Trader[] }) {
  const [first, second] = rows
  const outlier = first && second && first.pnl > 0 && first.pnl > second.pnl * 3 ? first : null
  const charted = outlier ? rows.slice(1) : rows
  const hasLoss = charted.some((r) => r.pnl < 0)
  const data = charted.map((r) => ({ rank: String(r.rank), profit: r.pnl >= 0 ? r.pnl : null, loss: r.pnl < 0 ? r.pnl : null }))
  return (
    <div className="flex flex-1 flex-col gap-4">
      {outlier ? (
        <p className="surface-well text-ink-2 w-fit rounded-lg px-3 py-2 text-xs">
          {t.dist.outlier.replace('{rank}', String(outlier.rank)).replace('{pnl}', usd(outlier.pnl, true))}
        </p>
      ) : null}
      <CategoryBars
        rows={data}
        index="rank"
        series={[
          { key: 'profit', label: t.dist.series.profit, color: 'accent' },
          ...(hasLoss ? [{ key: 'loss', label: t.dist.series.loss, color: 'down' as const }] : []),
        ]}
        format="usd"
        stacked
        height="lg"
        yAxisWidth={60}
        ariaLabel={t.dist.title}
        tipTitle={(label) => t.dist.tip.replace('{rank}', label)}
      />
    </div>
  )
}

function Signed({ value, text }: { value: number | null; text: string }) {
  if (value == null) return <span className="text-ink-4">{DASH}</span>
  return <span className={cn('font-medium', value > 0 ? 'text-up' : value < 0 ? 'text-down' : 'text-ink-2')}>{text}</span>
}

/** The leaderboard, sortable, with a name search. */
export function Leaderboard({ rows, returnHint, i, className }: { rows: Trader[]; returnHint?: string; i?: number; className?: string }) {
  const [query, setQuery] = useState('')
  const c = t.table.cols
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? rows.filter((r) => (r.name ?? '').toLowerCase().includes(q)) : rows
  }, [rows, query])

  const columns: Column<Trader>[] = [
    { key: 'rank', header: c.rank, w: 88, firstDir: 'asc', sort: (r) => r.rank, cell: (r) => <span className="num text-ink-3">{int(r.rank)}</span> },
    {
      key: 'name',
      header: c.name,
      w: 200,
      sort: (r) => r.name,
      cell: (r) => (r.name ? <span className="text-ink font-medium">{r.name}</span> : <span className="text-ink-3">{t.table.anonymous}</span>),
    },
    { key: 'pnl', header: c.pnl, align: 'right', w: 144, sort: (r) => r.pnl, cell: (r) => <Signed value={r.pnl} text={usd(r.pnl, true)} /> },
    { key: 'ret', header: c.ret, hint: returnHint ?? t.table.hints.ret, align: 'right', sort: (r) => r.returnPct, cell: (r) => <span className="text-ink-2">{pct(r.returnPct, 1, true)}</span> },
    { key: 'start', header: c.start, align: 'right', w: 128, sort: (r) => r.startEquity, cell: (r) => <span className="text-ink-2">{usd(r.startEquity)}</span> },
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
        empty={
          <Empty
            kind="search"
            title={t.table.empty.title}
            body={t.table.empty.body}
            action={<Button onClick={() => setQuery('')}>{common.search.clear}</Button>}
          />
        }
      />
    </Card>
  )
}
