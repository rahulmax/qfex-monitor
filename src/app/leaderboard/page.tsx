import type { Metadata } from 'next'
import { pageMeta, traders as t } from '@/content/copy'
import { getSnapshot } from '@/data'
import { dateShort, pct, share, sharesOf, usd } from '@/lib/format'
import { Leaderboard, PnlByRank } from '@/components/pages/leaderboard-panels'
import { Card, Grid } from '@/components/ui/card'
import { BarList, type BarTone } from '@/components/ui/bar-list'
import { Draw } from '@/components/ui/draw'
import { Empty } from '@/components/ui/empty'
import { Figure } from '@/components/ui/figure'
import { Stat, StatRow } from '@/components/ui/kpi'
import { Legend } from '@/components/ui/legend'
import { PageHeader, staleNote } from '@/components/ui/page-header'
import { CardMark } from '@/components/ui/card-pictograms'

export const metadata: Metadata = pageMeta(t.title, t.description)

export default async function LeaderboardPage() {
  const snapshot = await getSnapshot()
  const data = snapshot.traders

  if (!data || !data.rows.length) {
    return (
      <>
        <PageHeader title={t.title} description={t.description} asOf={snapshot.asOf} stale={staleNote(snapshot, ['traders'])} />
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
  const window = t.window.replace('{from}', dateShort(data.from)).replace('{to}', dateShort(data.to))
  const parts = [
    { key: 'top1', label: t.conc.top1, value: take(0, 1), tone: 'accent' },
    { key: 'next4', label: t.conc.next4, value: take(1, 5), tone: 'accent' },
    { key: 'next5', label: t.conc.next5, value: take(5, 10), tone: 'accent' },
    { key: 'rest', label: t.conc.rest, value: take(10, winners.length), tone: 'steel' },
  ] satisfies { key: string; label: string; value: number; tone: BarTone }[]
  // Shares of the whole that add up to exactly 100.
  const split = sharesOf(parts.map((p) => p.value), 1)

  return (
    <>
      {/* The list is one-sided. Say so once, here, before any figure is read. */}
      {/* Two lines of their own: run together they wrapped at a point that moved when the font arrived, and the page shifted. */}
      <PageHeader
        title={t.title}
        description={t.description}
        asOf={snapshot.asOf} stale={staleNote(snapshot, ['traders'])}
        meta={
          data.profitableOnly ? (
            <>
              <span className="block">{window}</span>
              <span className="block">{t.profitableOnly}</span>
            </>
          ) : (
            window
          )
        }
      />
      <Grid>
        <Card i={1} hero pictogram={<CardMark name="trophy" />} className="md:col-span-12 xl:col-span-5">
          <p className="text-ink-2 text-sm font-medium">{t.kpi.pnl.label}</p>
          <Figure value={usd(data.totalPnl, true)} size="xl" count i={1} className="mt-2" />
          <p className="text-ink-3 mt-2 text-xs">{t.kpi.pnl.note.replace('{n}', String(data.rows.length))}</p>
          <div className="mt-auto pt-8">
            <h2 className="text-md text-ink font-semibold">{t.conc.title}</h2>
            <p className="text-ink-3 mt-1 text-sm">{t.conc.lede}</p>
            <div className="mt-6 grid grid-cols-2 gap-4 sm:max-w-xs">
              <Stat label={t.conc.top5} value={share(profit ? take(0, 5) / profit : null, 0)} />
              <Stat label={t.conc.top10} value={share(profit ? take(0, 10) / profit : null, 0)} />
            </div>
            <Draw className="mt-6">
              <BarList
                ariaLabel={t.conc.title}
                max={100}
                items={parts.map((p, k) => ({ key: p.key, label: p.label, value: split[k], display: pct(split[k], 1), aside: usd(p.value), tone: p.tone }))}
              />
            </Draw>
          </div>
        </Card>

        <Card
          title={t.dist.title}
          lede={t.dist.lede}
          pictogram={<CardMark name="bars" />}
          i={2}
          className="md:col-span-12 xl:col-span-7"
          summary={
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
              <StatRow>
                <Stat label={t.dist.stat.top} value={usd(top?.pnl, true)} note={top?.name ?? t.table.anonymous} />
                <Stat label={t.dist.stat.median} value={usd(medianPnl, true)} />
                <Stat label={t.dist.stat.last.replace('{rank}', String(last.rank))} value={usd(last.pnl, true)} />
                <Stat label={t.dist.stat.equity} value={usd(data.totalEquity)} note={t.dist.stat.equityNote} />
              </StatRow>
              <Legend
                items={[
                  { key: 'profit', label: t.dist.series.profit, dot: 'bg-accent-400' },
                  ...(ranked.some((r) => r.pnl < 0) ? [{ key: 'loss', label: t.dist.series.loss, dot: 'bg-coral-400' }] : []),
                ]}
              />
            </div>
          }
        >
          <PnlByRank rows={ranked} />
        </Card>

        <Leaderboard rows={ranked} returnHint={data.returnPctBasis} i={3} className="md:col-span-12" />
      </Grid>
    </>
  )
}
