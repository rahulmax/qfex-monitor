'use client'

import { ArrowDownRight, ArrowUpRight, Pause, Play } from 'lucide-react'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { classes, live as t } from '@/content/copy'
import type { Market } from '@/data/types'
import { DASH, bps, clockSeconds, int, pct, price, usd } from '@/lib/format'
import { CLASS_DOT } from '@/lib/series'
import { marketHref } from '@/lib/events'
import { cn } from '@/lib/cn'
import { indexAt, useLiveIndex, useLiveStats, useLiveTrades, type LiveTrade } from '@/lib/live/feed'
import { fxOf, withLive, type LiveMarket } from '@/lib/live/markets'
import { SessionBadge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Chips } from '@/components/ui/controls'
import { DataTable, type Column } from '@/components/ui/data-table'
import { Button, Empty } from '@/components/ui/empty'
import { Stat, StatRow } from '@/components/ui/kpi'
import { Tick } from '@/components/ui/live'
import { Segmented } from '@/components/ui/segmented'

/** Rows in the trade tape. */
const TAPE_ROWS = 25
/** Rows in the gap board before "Show all". */
const GAP_ROWS = 25
/** A mark and an index reading further apart than this are not compared. */
const MATCH_MS = 5_000
/** The floor of the "liquid" filter on the gap board, in US dollars of 24h volume. */
const LIQUID = 100_000

const MIN_SIZES = { all: 0, k1: 1_000, k10: 10_000, k100: 100_000 } as const
type MinSize = keyof typeof MIN_SIZES

/** What a trade needs from its market: a name to show and a rate to US dollars. Markets newer than the snapshot get a plain guess. */
type Ref = { symbol: string; class: Market['class'] | null; quote: string; fx: number | null }

function refOf(byTicker: Map<string, Market>, ticker: string): Ref {
  const m = byTicker.get(ticker)
  if (m) return { symbol: m.symbol, class: m.class, quote: m.quote, fx: fxOf(m) }
  const [symbol, quote = 'USD'] = ticker.split('-')
  return { symbol, class: null, quote, fx: quote === 'USD' ? 1 : null }
}

/** A market's name; with a ticker, a link to the market's own live page. */
function MarketName({ name, cls, quote, ticker }: { name: string; cls: Market['class'] | null; quote: string; ticker?: string }) {
  return (
    <span className="flex items-center gap-2">
      <span
        aria-hidden="true"
        title={cls ? classes[cls].label : undefined}
        className={cn('size-2 shrink-0 rounded-full', cls ? CLASS_DOT[cls] : 'bg-grey-500')}
      />
      {ticker ? (
        <Link
          href={marketHref(ticker)}
          className="hit text-ink hover:decoration-accent-400 truncate rounded-sm font-semibold underline decoration-transparent decoration-2 underline-offset-4 transition-colors duration-150"
        >
          {name}
        </Link>
      ) : (
        <span className="text-ink truncate font-semibold">{name}</span>
      )}
      {cls ? <span className="sr-only">{classes[cls].label}</span> : null}
      {quote !== 'USD' ? <span className="text-ink-3 text-xs">{quote}</span> : null}
    </span>
  )
}

/** The live page: activity since it opened, the trade tape, and mark price against the index. */
export function LiveBoard({ markets }: { markets: Market[] }) {
  const byTicker = useMemo(() => new Map(markets.map((m) => [m.ticker, m])), [markets])
  return (
    <>
      <ActivityCard byTicker={byTicker} />
      <TapeCard byTicker={byTicker} />
      <GapCard markets={markets} />
    </>
  )
}

type Priced = LiveTrade & { ref: Ref; usd: number | null }

function usePricedTrades(byTicker: Map<string, Market>) {
  const { at, list, received, totals } = useLiveTrades()
  const trades = useMemo(
    () =>
      list.map((tr): Priced => {
        const ref = refOf(byTicker, tr.ticker)
        return { ...tr, ref, usd: ref.fx == null ? null : tr.size * tr.price * ref.fx }
      }),
    [list, byTicker],
  )
  return { at, trades, received, totals }
}

function ActivityCard({ byTicker }: { byTicker: Map<string, Market> }) {
  const { received, totals } = usePricedTrades(byTicker)
  const a = t.activity
  // From the feed's running totals, not the tape, which keeps only the latest trades.
  const sums = useMemo(() => {
    let volume = 0
    let bought = 0
    let largest: { usd: number; ref: Ref; side: LiveTrade['side'] } | null = null
    for (const [ticker, sum] of totals) {
      const ref = refOf(byTicker, ticker)
      if (ref.fx == null) continue
      volume += sum.notional * ref.fx
      bought += sum.bought * ref.fx
      const top = sum.largestNotional * ref.fx
      if (!largest || top > largest.usd) largest = { usd: top, ref, side: sum.largest.side }
    }
    return { volume, bought: volume > 0 ? (bought / volume) * 100 : null, largest }
  }, [totals, byTicker])

  return (
    <Card i={1} title={a.title} className="md:col-span-12">
      <StatRow>
        <Stat label={a.trades} value={<Tick value={received}>{int(received)}</Tick>} />
        <Stat label={a.volume} value={<Tick value={sums.volume}>{usd(sums.volume)}</Tick>} />
        <Stat label={a.buyShare} value={sums.bought == null ? DASH : pct(sums.bought, 0)} />
        <Stat
          label={a.largest}
          value={sums.largest ? usd(sums.largest.usd) : DASH}
          note={
            sums.largest
              ? a.largestNote.replace('{market}', sums.largest.ref.symbol).replace('{side}', t.tape.side[sums.largest.side].toLowerCase())
              : undefined
          }
        />
      </StatRow>
    </Card>
  )
}

function TapeCard({ byTicker }: { byTicker: Map<string, Market> }) {
  const { at, trades, received } = usePricedTrades(byTicker)
  const [min, setMin] = useState<MinSize>('all')
  // Paused, the tape keeps the trades it had; the count of what came since still moves.
  const [held, setHeld] = useState<{ trades: Priced[]; count: number } | null>(null)
  const shown = held?.trades ?? trades
  const rows = useMemo(
    () => shown.filter((tr) => MIN_SIZES[min] === 0 || (tr.usd ?? 0) >= MIN_SIZES[min]).slice(0, TAPE_ROWS),
    [shown, min],
  )
  const c = t.tape.cols

  const columns: Column<Priced>[] = useMemo(
    () => [
      { key: 'time', header: c.time, w: 92, cell: (tr) => <span className="num text-ink-3 tape-in text-xs">{clockSeconds(tr.t)}</span> },
      { key: 'market', header: c.market, w: 104, cell: (tr) => <span className="tape-in block"><MarketName name={tr.ref.symbol} cls={tr.ref.class} quote={tr.ref.quote} ticker={tr.ref.class ? tr.ticker : undefined} /></span> },
      {
        key: 'side',
        header: c.side,
        w: 76,
        cell: (tr) => {
          const Icon = tr.side === 'buy' ? ArrowUpRight : ArrowDownRight
          return (
            <span className={cn('tape-in inline-flex items-center gap-1 font-medium', tr.side === 'buy' ? 'text-accent-300' : 'text-coral-300')}>
              <Icon aria-hidden="true" strokeWidth={2.25} className="size-3.5" />
              {t.tape.side[tr.side]}
            </span>
          )
        },
      },
      { key: 'size', header: c.size, align: 'right', w: 72, cell: (tr) => <span className="tape-in font-medium">{tr.usd != null && tr.usd < 1 ? t.tape.underDollar : usd(tr.usd)}</span> },
      { key: 'price', header: c.price, align: 'right', w: 92, cell: (tr) => <span className="tape-in">{price(tr.price, tr.ref.quote)}</span> },
    ],
    [c],
  )

  // Counted from the feed's running total: the list stops growing at its cap.
  const toggle = () => setHeld(held ? null : { trades, count: received })
  const since = held ? Math.max(0, received - held.count) : 0

  return (
    <Card
      i={2}
      title={t.tape.title}
      lede={t.tape.lede}
      method="tape"
      flush
      className="md:col-span-12 2xl:col-span-5"
      bodyClassName="mt-0"
      footnote={t.tape.footnote.replace('{n}', String(TAPE_ROWS))}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4 sm:px-6">
        <Segmented
          label={t.tape.minLabel}
          size="sm"
          value={min}
          onChange={setMin}
          options={(Object.keys(MIN_SIZES) as MinSize[]).map((k) => ({ value: k, label: t.tape.min[k] }))}
        />
        <Button onClick={toggle} aria-pressed={held != null} className="ml-auto">
          {held ? <Play aria-hidden="true" className="size-3.5" /> : <Pause aria-hidden="true" className="size-3.5" />}
          {held ? t.tape.resume : t.tape.pause}
        </Button>
      </div>
      {held ? (
        <p className="text-ink-3 px-4 pb-3 text-xs sm:px-6" aria-live="polite">
          {t.tape.paused.replace('{n}', int(since))}
        </p>
      ) : null}
      {at === 0 && !held ? (
        <Empty kind="none" title={t.tape.waiting.title} body={t.tape.waiting.body} />
      ) : (
        <DataTable
          caption={t.tape.title}
          columns={columns}
          rows={rows}
          rowKey={(tr) => tr.id}
          sticky={false}
          dense
          empty={<Empty kind="none" title={t.tape.none.title} body={t.tape.none.body} />}
        />
      )}
    </Card>
  )
}

type GapRow = LiveMarket & { mark: number; index: number; gap: number }
type GapFilter = 'liquid' | 'all'

function GapCard({ markets: hourly }: { markets: Market[] }) {
  const stats = useLiveStats()
  const index = useLiveIndex()
  const [filter, setFilter] = useState<GapFilter>('liquid')
  const [all, setAll] = useState(false)
  const g = t.gap

  const { rows, internal } = useMemo(() => {
    const out: GapRow[] = []
    let internal = 0
    for (const m of withLive(hourly, stats.byTicker)) {
      const s = stats.byTicker.get(m.ticker)
      const readings = index.byTicker.get(m.ticker)
      if (!s?.mark || !readings?.length) continue
      if (!readings[readings.length - 1].external) {
        internal += 1
        continue
      }
      const markAt = stats.markTimes.get(m.ticker)
      const near = indexAt(readings, markAt)
      if (!near?.external || !(near.price > 0)) continue
      if (markAt !== undefined && Math.abs(near.t - markAt) > MATCH_MS) continue
      out.push({ ...m, mark: s.mark, index: near.price, gap: ((s.mark - near.price) / near.price) * 1e4 })
    }
    return { rows: out, internal }
  }, [hourly, stats, index])

  const filtered = useMemo(() => (filter === 'all' ? rows : rows.filter((r) => r.vol24h > LIQUID)), [rows, filter])
  const capped = !all && filtered.length > GAP_ROWS

  const columns: Column<GapRow>[] = useMemo(
    () => [
      { key: 'market', header: g.cols.market, w: 140, sort: (r) => r.symbol, cell: (r) => <MarketName name={r.symbol} cls={r.class} quote={r.quote} ticker={r.ticker} /> },
      {
        key: 'gap',
        header: g.cols.gap,
        hint: g.hints.gap,
        align: 'right',
        w: 96,
        // Largest gap either way first.
        sort: (r) => Math.abs(r.gap),
        cell: (r) => <span className="font-medium">{r.gap > 0 ? '+' : ''}{bps(r.gap)}</span>,
      },
      { key: 'mark', header: g.cols.mark, align: 'right', w: 104, cell: (r) => <Tick value={r.mark}>{price(r.mark, r.quote)}</Tick> },
      { key: 'index', header: g.cols.index, align: 'right', w: 104, cell: (r) => <Tick value={r.index}>{price(r.index, r.quote)}</Tick> },
      { key: 'session', header: g.cols.session, w: 136, cell: (r) => <SessionBadge session={r.sessionNow} /> },
      { key: 'volume', header: g.cols.volume, hint: g.hints.volume, align: 'right', w: 104, sort: (r) => r.vol24h, cell: (r) => usd(r.vol24h) },
    ],
    [g],
  )

  const waiting = stats.at === 0 || index.at === 0

  return (
    <Card
      i={3}
      title={g.title}
      lede={g.lede}
      method="markGap"
      flush
      className="md:col-span-12 2xl:col-span-7"
      bodyClassName="mt-0"
      footnote={g.footnote}
    >
      <div className="flex flex-col gap-2 p-4 sm:px-6">
        <Chips
          label={g.filterLabel}
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'liquid' as GapFilter, label: g.liquid, count: rows.filter((r) => r.vol24h > LIQUID).length },
            { value: 'all' as GapFilter, label: g.all, count: rows.length },
          ]}
        />
        {waiting ? null : (
          <p className="text-ink-3 text-xs">
            {g.count.replace('{n}', int(rows.length))} {internal ? g.internal.replace('{n}', int(internal)) : null}
          </p>
        )}
      </div>
      {waiting ? (
        <Empty kind="none" title={g.waiting.title} body={g.waiting.body} />
      ) : rows.length === 0 ? (
        <Empty kind="none" title={g.none.title} body={g.none.body} />
      ) : (
        <>
          <DataTable
            caption={g.title}
            columns={columns}
            rows={filtered}
            rowKey={(r) => r.ticker}
            initialSort={{ key: 'gap', dir: 'desc' }}
            limit={capped ? GAP_ROWS : undefined}
            sticky={false}
            dense
            empty={<Empty kind="none" title={g.none.title} body={g.none.body} />}
          />
          {filtered.length > GAP_ROWS ? (
            <div className="flex justify-center p-4">
              <Button aria-expanded={all} onClick={() => setAll(!all)}>
                {(all ? g.less : g.more).replace('{n}', String(all ? GAP_ROWS : filtered.length))}
              </Button>
            </div>
          ) : null}
        </>
      )}
    </Card>
  )
}
