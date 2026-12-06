'use client'

import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { useMemo, type ReactNode } from 'react'
import { live as liveCopy, market as t } from '@/content/copy'
import type { Market } from '@/data/types'
import { DASH, bps, clockSeconds, pct, price, priceDigits, usd } from '@/lib/format'
import { cn } from '@/lib/cn'
import { EMPTY, HISTORY_H, QfexStream, XyzStream, useNow, useStream, useView, type Trade } from '@/lib/live/market'
import { fxOf, spreadBps } from '@/lib/live/markets'
import type { SocketStatus } from '@/lib/live/socket'
import { LiveGapChart, LivePriceChart } from '@/components/charts/live-chart'
import { Card } from '@/components/ui/card'
import { DataTable, type Column } from '@/components/ui/data-table'
import { Empty } from '@/components/ui/empty'
import { Stat, StatRow } from '@/components/ui/kpi'
import { Legend } from '@/components/ui/legend'
import { Tick } from '@/components/ui/live'

/** Trades shown in the tape. */
const TAPE_ROWS = 20
/** Funding periods a year on trade.xyz, which funds every hour. */
const XYZ_HOURS_A_YEAR = 24 * 365

const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''))
const signedBps = (n: number | null) => (n == null ? DASH : `${n > 0 ? '+' : ''}${bps(n)}`)
const gapBps = (a: number | null, b: number | null) => (a != null && b != null && b > 0 ? (a / b - 1) * 1e4 : null)

/**
 * Both connections as one status, like Live's: a dot that breathes while every feed is live, and a
 * word. When one venue is down, the word names it.
 */
function FeedsStatus({ feeds }: { feeds: { label: string; status: SocketStatus }[] }) {
  const down = feeds.find((f) => f.status !== 'live')
  const word = down ? (feeds.length > 1 ? `${down.label}: ${liveCopy.status[down.status].toLowerCase()}` : liveCopy.status[down.status]) : liveCopy.status.live
  return (
    <span className="text-ink-2 inline-flex items-center gap-2 text-xs whitespace-nowrap" role="status">
      <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full', down ? 'bg-grey-500' : 'bg-accent-400 live-dot')} />
      {word}
    </span>
  )
}

/** Everything on a market's live page below the header. `coin` is the trade.xyz twin, or null. */
export function MarketLive({ market: m, coin }: { market: Market; coin: string | null }) {
  const qfex = useStream(m.ticker, (k) => new QfexStream(k))
  const xyz = useStream(coin, (k) => new XyzStream(k))
  const q = useView(qfex, EMPTY.qfex)
  const x = useView(xyz, EMPTY.xyz)
  const now = useNow()
  // trade.xyz quotes in US dollars; this puts its prices in the QFEX market's own currency.
  const fx = fxOf(m)
  const xyzScale = 1 / fx
  const both = coin != null
  const vars = { symbol: m.symbol, h: HISTORY_H, quote: m.quote === 'USD' ? 'US dollars' : m.quote }

  const xyzMark = x.mark != null ? x.mark * xyzScale : null
  const markGap = q.indexExternal === false ? null : gapBps(q.mark, q.index)

  const feeds = [{ label: t.status.qfex, status: q.status }, ...(both ? [{ label: t.status.xyz, status: x.status }] : [])]
  const status = <FeedsStatus feeds={feeds} />

  return (
    <>
      <Card
        i={1}
        title={t.price.title}
        lede={both ? t.price.lede : t.price.ledeSolo}
        actions={status}
        className="md:col-span-12 xl:col-span-8"
        footnote={fill(t.price.footnote, { ...vars, converted: both && m.quote !== 'USD' ? t.price.converted : '' })}
        summary={
          <StatRow>
            <Stat label={t.price.mark} value={<Tick value={q.mark}>{price(q.mark, m.quote)}</Tick>} />
            <Stat
              label={t.price.index}
              value={<Tick value={q.index}>{price(q.index, m.quote)}</Tick>}
              note={q.indexExternal === false ? t.price.indexOwn : undefined}
              hint={q.indexExternal === false ? t.price.indexOwnHint : undefined}
            />
            <Stat label={t.price.markGap} hint={t.price.markGapHint} value={signedBps(markGap)} />
            {both ? (
              <>
                <Stat label={t.price.xyzMark} dot="bg-peri-400" value={<Tick value={xyzMark}>{price(xyzMark, m.quote)}</Tick>} />
                <Stat label={t.price.venueGap} hint={t.price.venueGapHint} value={signedBps(gapBps(q.mark, xyzMark))} />
              </>
            ) : null}
          </StatRow>
        }
      >
        <LivePriceChart
          qfex={qfex}
          xyz={xyz}
          xyzScale={xyzScale}
          digits={priceDigits(m.localPrice)}
          label={fill(both ? t.price.chartLabelBoth : t.price.chartLabel, vars)}
        />
        {both ? (
          <Legend
            className="mt-3"
            items={[
              { key: 'qfex', label: t.price.legend.qfex, dot: 'bg-accent-400' },
              { key: 'xyz', label: t.price.legend.xyz, dot: 'bg-peri-400', line: true },
            ]}
          />
        ) : null}
      </Card>

      <VenuesCard market={m} q={q} x={both ? x : null} xyzScale={xyzScale} now={now} />

      {both && qfex && xyz ? (
        <Card
          i={3}
          title={t.gap.title}
          lede={t.gap.lede}
          method="venueGap"
          className="md:col-span-12 xl:col-span-8"
          footnote={t.gap.footnote}
          summary={
            <StatRow>
              <Stat label={t.gap.now} value={signedBps(gapBps(q.mark, xyzMark))} />
            </StatRow>
          }
        >
          <LiveGapChart qfex={qfex} xyz={xyz} xyzScale={xyzScale} label={fill(t.gap.chartLabel, vars)} className="xl:h-auto xl:min-h-48 xl:flex-1" />
        </Card>
      ) : null}

      <TapeCard market={m} trades={q.trades} className={both ? 'xl:col-span-4' : 'xl:col-span-12'} />
    </>
  )
}

type View = { q: typeof EMPTY.qfex; x: typeof EMPTY.xyz | null }

function age(at: number | null, now: number): string {
  if (at == null || now === 0) return t.venues.waiting
  const s = Math.max(0, Math.round((now - at) / 1000))
  return s < 120 ? fill(t.venues.seconds, { n: s }) : fill(t.venues.minutes, { n: Math.round(s / 60) })
}

/** Bid, ask, spread, funding, open interest and volume on each venue, side by side. */
function VenuesCard({ market: m, q, x, xyzScale, now }: View & { market: Market; xyzScale: number; now: number }) {
  const fx = fxOf(m)
  const qMark = q.mark ?? m.localPrice
  const qOi = q.oiContracts != null ? (q.oiContracts / 2) * qMark * fx : m.oi
  const qVol = q.vol24h != null ? q.vol24h * fx : m.vol24h
  const qFunding = m.fundingApr == null ? DASH : `${pct(m.fundingApr, 1, true)}${m.fundingPaused ? `, ${t.venues.paused}` : ''}`
  const xPx = (n: number | null) => (n != null ? n * xyzScale : null)

  const rows: { key: keyof typeof t.venues.rows; qfex: ReactNode; xyz: ReactNode }[] = [
    { key: 'bid', qfex: <Tick value={q.bid}>{price(q.bid, m.quote)}</Tick>, xyz: x ? <Tick value={x.bid}>{price(xPx(x.bid), m.quote)}</Tick> : null },
    { key: 'ask', qfex: <Tick value={q.ask}>{price(q.ask, m.quote)}</Tick>, xyz: x ? <Tick value={x.ask}>{price(xPx(x.ask), m.quote)}</Tick> : null },
    { key: 'spread', qfex: bps(spreadBps(q.bid, q.ask)), xyz: x ? bps(spreadBps(x.bid, x.ask)) : null },
    {
      key: 'funding',
      qfex: qFunding,
      xyz: x ? (x.fundingHourly == null ? DASH : pct(x.fundingHourly * XYZ_HOURS_A_YEAR * 100, 1, true)) : null,
    },
    { key: 'oi', qfex: usd(qOi), xyz: x ? usd(x.oiBase != null && x.mark != null ? x.oiBase * x.mark : null) : null },
    { key: 'volume', qfex: usd(qVol), xyz: x ? usd(x.vol24h) : null },
    { key: 'updated', qfex: age(q.at, now), xyz: x ? age(x.at, now) : null },
  ]
  const c = t.venues.cols

  return (
    <Card
      i={2}
      title={x ? t.venues.title : t.venues.titleSolo}
      className="md:col-span-12 xl:col-span-4 xl:self-start"
      footnote={x ? t.venues.footnote : t.venues.footnoteSolo}
    >
      <table className="w-full text-sm">
        <caption className="sr-only">{x ? t.venues.title : t.venues.titleSolo}</caption>
        <thead>
          <tr className="text-ink-3 text-xs">
            <th scope="col" className="pb-2 text-left font-normal">
              <span className="sr-only">{c.what}</span>
            </th>
            <th scope="col" className="pb-2 text-right font-normal">
              {c.qfex}
            </th>
            {x ? (
              <th scope="col" className="pb-2 pl-4 text-right font-normal">
                {c.xyz}
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody className="divide-line divide-y">
          {rows.map((r) => (
            <tr key={r.key}>
              <th scope="row" className="text-ink-3 py-2 text-left font-normal">
                {t.venues.rows[r.key]}
              </th>
              <td className="num text-ink py-2 text-right font-medium">{r.qfex}</td>
              {x ? <td className="num text-ink py-2 pl-4 text-right font-medium">{r.xyz}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>
      {x ? null : <p className="text-ink-3 mt-4 text-sm">{fill(t.venues.solo, { symbol: m.symbol })}</p>}
    </Card>
  )
}

type Priced = Trade & { usd: number }

/** QFEX trades in this market since the page opened. */
function TapeCard({ market: m, trades, className }: { market: Market; trades: Trade[]; className?: string }) {
  const fx = fxOf(m)
  const rows = useMemo(() => trades.slice(0, TAPE_ROWS).map((tr): Priced => ({ ...tr, usd: tr.size * tr.price * fx })), [trades, fx])
  const c = t.tape.cols
  const columns: Column<Priced>[] = useMemo(
    () => [
      { key: 'time', header: c.time, w: 92, cell: (tr) => <span className="num text-ink-3 tape-in text-xs">{clockSeconds(tr.t)}</span> },
      {
        key: 'side',
        header: c.side,
        w: 76,
        cell: (tr) => {
          const Icon = tr.side === 'buy' ? ArrowUpRight : ArrowDownRight
          return (
            <span className={cn('tape-in inline-flex items-center gap-1 font-medium', tr.side === 'buy' ? 'text-accent-300' : 'text-coral-300')}>
              <Icon aria-hidden="true" strokeWidth={2.25} className="size-3.5" />
              {liveCopy.tape.side[tr.side]}
            </span>
          )
        },
      },
      { key: 'size', header: c.size, align: 'right', w: 72, cell: (tr) => <span className="tape-in font-medium">{tr.usd < 1 ? liveCopy.tape.underDollar : usd(tr.usd)}</span> },
      { key: 'price', header: c.price, align: 'right', w: 92, cell: (tr) => <span className="tape-in">{price(tr.price, m.quote)}</span> },
    ],
    [c, m.quote],
  )
  return (
    <Card
      i={4}
      title={t.tape.title}
      lede={fill(t.tape.lede, { symbol: m.symbol })}
      flush
      className={cn('md:col-span-12', className)}
      bodyClassName="mt-4"
      footnote={fill(t.tape.footnote, { n: TAPE_ROWS })}
    >
      {rows.length === 0 ? (
        <Empty kind="none" title={t.tape.waiting.title} body={t.tape.waiting.body} />
      ) : (
        <DataTable caption={t.tape.title} columns={columns} rows={rows} rowKey={(tr) => tr.id} sticky={false} dense />
      )}
    </Card>
  )
}
