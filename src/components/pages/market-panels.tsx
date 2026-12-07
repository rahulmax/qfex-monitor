'use client'

import { ArrowUpRight } from 'lucide-react'
import { useMemo, type ReactNode } from 'react'
import { market as t, sessions as sessionCopy } from '@/content/copy'
import type { Market, MarketDetail, Session } from '@/data/types'
import { DASH, bps, dateLong, pct, price, usd, wait } from '@/lib/format'
import { cn } from '@/lib/cn'
import { nextHour, spanAt } from '@/lib/live/detail'
import type { Level, QfexView } from '@/lib/live/market'
import { fxOf, spreadBps } from '@/lib/live/markets'
import { Card } from '@/components/ui/card'
import { buttonClass } from '@/components/ui/button-class'
import { Empty } from '@/components/ui/empty'
import { Hint } from '@/components/ui/hint'
import { Stat, StatRow } from '@/components/ui/kpi'
import { SessionGlyph } from '@/components/ui/badge'
import { BarListBones } from '@/components/ui/skeleton'

/** Price levels a side in the ladder: enough to read the book, short enough to sit beside the chart. */
export const BOOK_LEVELS = 8

const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''))

/** The QFEX page for a market. */
export const tradeHref = (ticker: string) => `https://qfex.com/trade/${encodeURIComponent(ticker)}`

/** 'America/New_York' as 'New York'. */
const zoneName = (tz: string) => (tz.split('/').pop() ?? tz).replace(/_/g, ' ')

const localTime = (tz: string, now: number) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now)

/* ---------- the status row ---------- */

function Cell({ label, hint, value, note }: { label: string; hint?: string; value: ReactNode; note?: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <p className="label-caps text-ink-4">
        {label}
        {hint ? <Hint text={hint} className="ml-1.5 align-[-3px]" /> : null}
      </p>
      <div className="text-ink flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm font-semibold">{value}</div>
      {note ? <p className="text-ink-3 text-xs">{note}</p> : null}
    </div>
  )
}

/** A countdown after a state: "Open · Closes in 3 h 12 min". The wait is tabular, so it ticks in place. */
function Then({ children }: { children: ReactNode }) {
  return (
    <span className="text-ink-3 font-normal">
      <span aria-hidden="true" className="mr-2">
        ·
      </span>
      <span className="num">{children}</span>
    </span>
  )
}

/**
 * What a trader checks before anything else, in one row: is the reference market open and when that
 * changes, is funding running and when it next charges, how much leverage, and a way to the market
 * on QFEX. Countdowns come from the schedules in `detail`; until it loads, the snapshot's session.
 */
export function StatusRow({ market: m, detail, now }: { market: Market; detail: MarketDetail | null; now: number }) {
  const b = t.bar

  const session = spanAt(detail?.sessions8d ?? null, now)
  // Only from the schedule: the snapshot's session can be an hour old, and wrong at a session change.
  const sessionNow: Session | null = session?.now.state ?? null
  const sessionCell =
    detail && !detail.sessions8d ? (
      <Cell label={b.session} value={b.sessionAround} note={b.sessionAroundNote} />
    ) : (
      <Cell
        label={b.session}
        value={
          sessionNow ? (
            <>
              <span className="inline-flex items-center gap-2" title={sessionCopy[sessionNow].note}>
                <SessionGlyph session={sessionNow} />
                {sessionCopy[sessionNow].label}
              </span>
              {session?.next ? <Then>{fill(b.next[session.next.state], { span: wait(session.next.from - now) })}</Then> : null}
            </>
          ) : (
            DASH
          )
        }
        note={detail?.tz && now ? fill(b.localTime, { time: localTime(detail.tz, now), zone: zoneName(detail.tz) }) : null}
      />
    )

  const funding = spanAt(detail?.funding8d ?? null, now)
  // Unknown until the schedule loads; no schedule means funding never pauses.
  const paused: boolean | null = !detail ? null : funding ? funding.now.state === 'paused' : false
  const hours = detail?.fundingHoursPerWeek ?? m.fundingHoursPerWeek
  const fundingWait = !now || paused == null
    ? null
    : paused
      ? funding?.next
        ? fill(b.fundingResumes, { span: wait(funding.next.from - now) })
        : null
      : fill(b.fundingNext, { span: wait(nextHour(now) - now) })
  const fundingCell = (
    <Cell
      label={b.funding}
      hint={fill(b.fundingHint, { hours: Number(hours.toFixed(1)), symbol: m.symbol })}
      value={
        paused == null ? (
          DASH
        ) : (
          <>
            <span className="inline-flex items-center gap-2">
              <span aria-hidden="true" className={cn('size-2 rounded-full', paused ? 'bg-grey-500' : 'bg-accent-400 live-dot')} />
              {paused ? b.fundingPaused : b.fundingOn}
            </span>
            {fundingWait ? <Then>{fundingWait}</Then> : null}
          </>
        )
      }
      note={detail && !detail.funding8d ? b.fundingAlways : null}
    />
  )

  const lev = detail?.limits?.maxLeverage ?? m.maxLeverage
  const leverageCell = (
    <Cell
      label={b.leverage}
      value={lev ? fill(b.leverageValue, { n: lev }) : DASH}
      note={detail?.limits ? (detail.limits.margin === 'cross' ? b.cross : b.isolated) : null}
    />
  )

  return (
    <Card i={0} flush as="div" className="md:col-span-12" bodyClassName="px-4 py-4 sm:px-6">
      <h2 className="sr-only">{fill(b.label, { symbol: m.symbol })}</h2>
      <div className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-[repeat(3,minmax(0,1fr))_auto] lg:items-center">
        {sessionCell}
        {fundingCell}
        {leverageCell}
        <a
          href={tradeHref(m.ticker)}
          target="_blank"
          rel="noopener"
          aria-label={fill(b.tradeLabel, { symbol: m.symbol })}
          className={cn(buttonClass, 'group w-fit sm:col-span-2 lg:col-span-1 lg:justify-self-end')}
        >
          {b.trade}
          <ArrowUpRight aria-hidden="true" className="text-ink-3 group-hover:text-ink size-4 transition-colors duration-150" />
        </a>
      </div>
    </Card>
  )
}

/* ---------- a low-to-high track with a tick ---------- */

/**
 * Where a price sits between two others: a rail, with a tick at the price. Used for the 24-hour range
 * and the price band, so both read the same way.
 */
export function Track({ low, high, at, label, className }: { low: number; high: number; at: number | null; label: string; className?: string }) {
  const f = at != null && high > low ? Math.min(1, Math.max(0, (at - low) / (high - low))) : null
  return (
    <div role="img" aria-label={label} className={cn('relative h-2.5', className)}>
      <span aria-hidden="true" className="bg-grey-700 absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full" />
      {f != null ? (
        <>
          <span aria-hidden="true" className="bg-accent-400/35 absolute top-1/2 left-0 h-1 -translate-y-1/2 rounded-full" style={{ width: `${f * 100}%` }} />
          <span
            aria-hidden="true"
            className="bg-ink absolute top-0 h-2.5 w-0.5 -translate-x-1/2 rounded-full transition-[left] duration-300 ease-out"
            style={{ left: `${f * 100}%` }}
          />
        </>
      ) : null}
    </div>
  )
}

/* ---------- the order book ---------- */

type Row = { price: number; usd: number; total: number }

function sideRows(levels: Level[], fx: number): Row[] {
  let total = 0
  return levels.slice(0, BOOK_LEVELS).map(([p, q]) => {
    const value = p * q * fx
    total += value
    return { price: p, usd: value, total }
  })
}

/** A level's dollars: a few cents is real size, not none. */
const levelUsd = (n: number) => (n > 0 && n < 1 ? '<$1' : usd(n))

function Ladder({ rows, side, max, quote }: { rows: Row[]; side: 'bid' | 'ask'; max: number; quote: string }) {
  return (
    <>
      {rows.map((r) => {
        // The running total from the best price, as a bar drawn in from the right edge of the row.
        const w = max > 0 ? (r.total / max) * 100 : 0
        const tint = `color-mix(in oklab, var(${side === 'bid' ? '--color-accent-400' : '--color-coral-400'}) 13%, transparent)`
        return (
          <tr key={r.price} style={{ backgroundImage: `linear-gradient(to left, ${tint} ${w}%, transparent ${w}%)` }}>
            <td className={cn('py-1 pr-3 pl-2 font-medium', side === 'bid' ? 'text-accent-300' : 'text-coral-300')}>{price(r.price, quote)}</td>
            <td className="text-ink-2 py-1 pr-3 text-right">{levelUsd(r.usd)}</td>
            <td className="text-ink-3 py-1 pr-2 text-right">{levelUsd(r.total)}</td>
          </tr>
        )
      })}
    </>
  )
}

/**
 * QFEX's book for the market: the best levels each side around the spread, with running totals as
 * bars, how the dollars split between bids and asks, and the price band orders must sit inside.
 */
export function BookCard({ market: m, q, className }: { market: Market; q: QfexView; className?: string }) {
  const fx = fxOf(m)
  const b = t.book
  const asks = useMemo(() => sideRows(q.asks, fx), [q.asks, fx])
  const bids = useMemo(() => sideRows(q.bids, fx), [q.bids, fx])
  const max = Math.max(asks.at(-1)?.total ?? 0, bids.at(-1)?.total ?? 0)
  const bidUsd = bids.at(-1)?.total ?? 0
  const askUsd = asks.at(-1)?.total ?? 0
  const bidShare = bidUsd + askUsd > 0 ? bidUsd / (bidUsd + askUsd) : null
  // From the ladder itself, so the spread row always matches the rows around it.
  const bestBid = q.bids[0]?.[0] ?? null
  const bestAsk = q.asks[0]?.[0] ?? null
  const mark = q.mark
  const band = q.bandLow != null && q.bandHigh != null && mark != null ? { low: q.bandLow, high: q.bandHigh } : null
  const c = b.cols

  return (
    <Card
      i={2}
      title={b.title}
      lede={fill(b.lede, { n: BOOK_LEVELS })}
      className={className}
      footnote={b.footnote}
      summary={
        bidShare != null ? (
          <div className="flex flex-col gap-2">
            <p className="text-ink-3 text-xs">
              {b.balance}
              <Hint text={b.balanceHint} className="ml-1 align-[-3px]" />
            </p>
            <div className="flex h-2 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
              <span className="bg-accent-400/70 transition-[flex-grow] duration-300 ease-out" style={{ flexGrow: bidShare }} />
              <span className="bg-coral-400/70 transition-[flex-grow] duration-300 ease-out" style={{ flexGrow: 1 - bidShare }} />
            </div>
            <p className="num flex justify-between text-xs">
              <span className="text-accent-300">
                {b.bids} {pct(bidShare * 100, 0)}
              </span>
              <span className="text-coral-300">
                {pct((1 - bidShare) * 100, 0)} {b.asks}
              </span>
            </p>
          </div>
        ) : null
      }
    >
      {asks.length + bids.length === 0 ? (
        <Empty kind="none" title={b.waiting.title} body={b.waiting.body} />
      ) : (
        <table className="num -mx-2 w-[calc(100%+1rem)] text-xs">
          <caption className="sr-only">{fill(b.caption, { symbol: m.symbol })}</caption>
          <thead>
            <tr className="text-ink-4">
              <th scope="col" className="pb-1.5 pl-2 text-left font-normal">
                {c.price}
              </th>
              <th scope="col" className="pr-3 pb-1.5 text-right font-normal">
                {c.size}
              </th>
              <th scope="col" className="pr-2 pb-1.5 text-right font-normal">
                {c.total}
              </th>
            </tr>
          </thead>
          <tbody>
            <Ladder rows={[...asks].reverse()} side="ask" max={max} quote={m.quote} />
            <tr>
              <td colSpan={3} className="py-1.5">
                <div className="border-line text-ink-3 flex items-center justify-between border-y border-dashed px-2 py-1.5">
                  <span className="text-ink-2 font-medium">{price(mark, m.quote)}</span>
                  <span>{fill(b.spread, { bps: bps(spreadBps(bestBid, bestAsk)) })}</span>
                </div>
              </td>
            </tr>
            <Ladder rows={bids} side="bid" max={max} quote={m.quote} />
          </tbody>
        </table>
      )}

      {band ? (
        <div className="border-line mt-5 flex flex-col gap-2 border-t pt-4">
          <p className="text-ink-3 flex items-center justify-between text-xs">
            <span>
              {b.band}
              <Hint text={b.bandHint} className="ml-1 align-[-3px]" />
            </span>
            <span className="num">{fill(b.bandRoom, { down: pct(((mark! - band.low) / mark!) * 100, 1), up: pct(((band.high - mark!) / mark!) * 100, 1) })}</span>
          </p>
          <Track low={band.low} high={band.high} at={mark} label={fill(b.bandLabel, { low: price(band.low, m.quote), high: price(band.high, m.quote) })} />
          <p className="num text-ink-3 flex justify-between text-xs">
            <span>{price(band.low, m.quote)}</span>
            <span>{price(band.high, m.quote)}</span>
          </p>
        </div>
      ) : null}
    </Card>
  )
}

/* ---------- leverage and limits ---------- */

type Tier = { from: number; to: number; cap: number }

/** Consecutive leverages with the same cap as one step: 1×, 2×, 3–5×, 6–10×. */
function steps(tiers: { leverage: number; maxPosition: number }[]): Tier[] {
  const out: Tier[] = []
  for (const x of tiers) {
    const last = out[out.length - 1]
    if (last && last.cap === x.maxPosition) last.to = x.leverage
    else out.push({ from: x.leverage, to: x.leverage, cap: x.maxPosition })
  }
  return out
}

/**
 * QFEX's caps for the market: the largest position at each leverage as a step list, and the
 * contract's terms (margin, collateral, steps, funding, the per-account open interest cap).
 */
export function LimitsCard({ market: m, detail, className }: { market: Market; detail: MarketDetail | null; className?: string }) {
  const l = t.limits
  const lim = detail?.limits ?? null
  const fx = fxOf(m)
  // Caps are in US dollars for most markets and in the quote currency for some; both read in dollars here.
  const toUsd = (n: number) => (lim && lim.currency !== 'USD' && lim.currency === m.quote ? n * fx : n)
  const money = (n: number) => (lim && lim.currency !== 'USD' && lim.currency !== m.quote ? `${usd(n).replace('$', '')} ${lim.currency}` : usd(toUsd(n)))
  const tiers = useMemo(() => (lim ? steps(lim.tiers) : []), [lim])
  const caps = tiers.map((x) => x.cap).filter((x) => x > 0)
  const lo = Math.log10(Math.min(...caps))
  const hi = Math.log10(Math.max(...caps))
  // Caps span two or three orders of magnitude, so the bars are on a log scale; the smallest keeps a stub.
  const width = (cap: number) => (hi > lo ? 0.12 + 0.88 * ((Math.log10(cap) - lo) / (hi - lo)) : 1)

  const k = detail?.contract
  const f = l.facts
  const facts: [string, ReactNode][] = detail
    ? [
        [f.margin, lim ? (lim.margin === 'cross' ? f.cross : f.isolated) : DASH],
        [f.collateral, k?.marginAsset ?? DASH],
        [f.tick, k?.tickSize != null ? `${k.tickSize} ${m.quote}` : DASH],
        [f.lot, k?.lotSize != null ? `${k.lotSize} ${m.symbol}` : DASH],
        [f.funding, fill(f.fundingValue, { hours: Number(detail.fundingHoursPerWeek.toFixed(1)) })],
        ...(detail.listed != null ? [[f.listed, dateLong(new Date(detail.listed))] as [string, ReactNode]] : []),
        ...(k?.oiCapFrom != null && k.oiCapPct != null
          ? [[f.cap, fill(f.capValue, { pct: k.oiCapPct, from: usd(m.quote === 'USD' ? k.oiCapFrom : k.oiCapFrom * fx) })] as [string, ReactNode]]
          : []),
      ]
    : []

  return (
    <Card
      i={6}
      title={l.title}
      lede={l.lede}
      className={className}
      footnote={lim ? `${l.footnote}${lim.currency !== 'USD' && lim.currency === m.quote ? fill(l.converted, { currency: lim.currency }) : ''}` : null}
      summary={
        lim ? (
          <StatRow>
            <Stat label={l.max} value={`${lim.maxLeverage}×`} />
            <Stat label={l.atOne} value={money(lim.maxPosition)} note={l.atOneNote} />
            <Stat label={fill(l.atMax, { n: lim.maxLeverage })} value={money(lim.maxPositionAtMax)} />
          </StatRow>
        ) : null
      }
    >
      {!detail ? (
        <BarListBones rows={6} />
      ) : !lim ? (
        <Empty kind="none" title={l.none.title} body={l.none.body} />
      ) : (
        <div className="flex flex-col gap-6">
          <ul aria-label={l.tiersLabel} className="flex flex-col gap-1.5">
            {tiers.map((x) => (
              <li key={x.from} className="num grid grid-cols-[3.5rem_minmax(0,1fr)_4.5rem] items-center gap-3 text-xs">
                <span className="text-ink-3">{x.from === x.to ? fill(l.tierOne, { n: x.from }) : fill(l.tierRange, { from: x.from, to: x.to })}</span>
                <span aria-hidden="true" className="bg-grey-750 h-2 overflow-hidden rounded-full">
                  <span className="bg-peri-400/60 block h-full rounded-full" style={{ width: `${width(x.cap) * 100}%` }} />
                </span>
                <span className="text-ink text-right font-medium">{money(x.cap)}</span>
              </li>
            ))}
          </ul>
          <dl className="border-line grid grid-cols-2 gap-x-6 gap-y-3 border-t pt-4 text-sm">
            {facts.map(([label, value]) => (
              <div key={label} className={cn('flex min-w-0 flex-col gap-0.5', label === f.cap && 'col-span-2')}>
                <dt className="text-ink-3 text-xs">{label}</dt>
                <dd className="text-ink num font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </Card>
  )
}
