import type { Metadata } from 'next'
import { traders as t } from '@/content/copy'
import { getSnapshot } from '@/data'
import { dateShort, int, share, usd, usdParts } from '@/lib/format'
import { Leaderboard, PnlByRank } from '@/components/pages/traders-panels'
import { Card, Grid } from '@/components/ui/card'
import { CategoryBar } from '@/components/ui/category-bar'
import { Draw } from '@/components/ui/draw'
import { Empty } from '@/components/ui/empty'
import { Kpi, Stat } from '@/components/ui/kpi'
import { Legend } from '@/components/ui/legend'
import { PageHeader } from '@/components/ui/page-header'

export const metadata: Metadata = { title: t.title, description: t.description }

export default async function TradersPage() {
  const snapshot = await getSnapshot()
  const data = snapshot.traders

  if (!data || !data.rows.length) {
    return (
      <>
        <PageHeader title={t.title} description={t.description} asOf={snapshot.asOf} />
        <Card i={1}>
          <Empty />
        </Card>
      </>
    )
  }

  const ranked = [...data.rows].sort((a, b) => a.rank - b.rank)
  const winners = [...data.rows].filter((r) => r.pnl > 0).sort((a, b) => b.pnl - a.pnl)
  const profit = winners.reduce((a, r) => a + r.pnl, 0)
  const take = (from: number, to: number) => winners.slice(from, to).reduce((a, r) => a + r.pnl, 0)
  const top = winners[0]
  const byPnl = ranked.map((r) => r.pnl).sort((a, b) => a - b)
  const medianPnl = byPnl.length % 2 ? byPnl[(byPnl.length - 1) / 2] : (byPnl[byPnl.length / 2 - 1] + byPnl[byPnl.length / 2]) / 2
  const last = ranked[ranked.length - 1]
  const meta = t.window.replace('{from}', dateShort(data.from)).replace('{to}', dateShort(data.to))
  const parts = [
    { key: 'top1', label: t.conc.top1, value: take(0, 1), dot: 'bg-accent-300' },
    { key: 'next4', label: t.conc.next4, value: take(1, 5), dot: 'bg-accent-500' },
    { key: 'next5', label: t.conc.next5, value: take(5, 10), dot: 'bg-accent-700' },
    { key: 'rest', label: t.conc.rest, value: take(10, winners.length), dot: 'bg-grey-600' },
  ]

  return (
    <>
      <PageHeader title={t.title} description={t.description} asOf={snapshot.asOf} meta={meta} />
      <Grid>
        <div className="grid grid-cols-2 gap-4 md:col-span-12 xl:grid-cols-4 xl:gap-6">
          <Kpi i={1} label={t.kpi.pnl.label} value={usdParts(data.totalPnl, true)} note={t.kpi.pnl.note.replace('{n}', String(data.rows.length))} />
          <Kpi i={2} label={t.kpi.profitable.label} value={int(data.profitable)} note={t.kpi.profitable.of.replace('{n}', String(data.rows.length))} />
          <Kpi i={3} label={t.kpi.equity.label} value={usdParts(data.totalEquity)} note={t.kpi.equity.note} />
          <Kpi i={4} label={t.kpi.top.label} value={usdParts(top?.pnl, true)} note={top?.name ?? t.table.anonymous} />
        </div>

        <Card
          title={t.dist.title}
          lede={t.dist.lede}
          footnote={t.dist.footnote}
          i={5}
          className="md:col-span-12 xl:col-span-8"
          summary={
            <Legend
              items={[
                { key: 'profit', label: t.dist.series.profit, dot: 'bg-accent-400' },
                ...(ranked.some((r) => r.pnl < 0) ? [{ key: 'loss', label: t.dist.series.loss, dot: 'bg-coral-400' }] : []),
              ]}
            />
          }
        >
          <PnlByRank rows={ranked} />
        </Card>

        <Card title={t.conc.title} lede={t.conc.lede} footnote={t.conc.footnote} i={6} className="md:col-span-12 xl:col-span-4">
          <div className="grid grid-cols-3 gap-4">
            <Stat label={t.conc.top1} value={share(profit ? take(0, 1) / profit : null, 0)} />
            <Stat label={t.conc.top5} value={share(profit ? take(0, 5) / profit : null, 0)} />
            <Stat label={t.conc.top10} value={share(profit ? take(0, 10) / profit : null, 0)} />
          </div>
          <Draw className="mt-6">
            <CategoryBar size="md" ariaLabel={t.conc.title} segments={parts} />
          </Draw>
          <ul className="mt-6 flex flex-col gap-3">
            {parts.map((p) => (
              <li key={p.key} className="flex items-baseline gap-2 text-sm">
                <span aria-hidden="true" className={`size-2 shrink-0 self-center rounded-full ${p.dot}`} />
                <span className="text-ink-2">{p.label}</span>
                <span className="num text-ink font-semibold">{usd(p.value)}</span>
                <span className="num text-ink-3 text-xs">{share(profit ? p.value / profit : null, 0)}</span>
              </li>
            ))}
          </ul>
          {/* The other end of the list, so the top account's share has something to be read against. */}
          <div className="mt-auto pt-6">
            <div className="border-line grid grid-cols-3 gap-4 border-t pt-4">
              <Stat size="sm" label={t.conc.median} value={usd(medianPnl, true)} />
              <Stat size="sm" label={t.conc.last.replace('{rank}', String(last.rank))} value={usd(last.pnl, true)} />
            </div>
          </div>
        </Card>

        <Leaderboard rows={ranked} i={7} className="overflow-hidden md:col-span-12" />
      </Grid>
    </>
  )
}
