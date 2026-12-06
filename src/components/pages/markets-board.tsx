'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Suspense, useLayoutEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { classes, empty, markets as t } from '@/content/copy'
import type { AssetClass, CalendarEvent, Market } from '@/data/types'
import { DASH, bps, clock, dateDay, int, pct, price, share, usd } from '@/lib/format'
import { useLiveStats } from '@/lib/live/feed'
import { withLive, type LiveMarket } from '@/lib/live/markets'
import { marketHref } from '@/lib/events'
import { CLASS_DOT, CLASS_ORDER } from '@/lib/series'
import { cn } from '@/lib/cn'
import { Spark } from '@/components/charts/spark'
import { SessionBadge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Chip, Chips, SearchInput } from '@/components/ui/controls'
import { DataTable, type Column } from '@/components/ui/data-table'
import { Delta } from '@/components/ui/delta'
import { Button, Empty } from '@/components/ui/empty'
import { LiveStatus, Tick } from '@/components/ui/live'
import { Segmented } from '@/components/ui/segmented'

type View = 'table' | 'funding' | 'earnings'
type Filter = 'all' | AssetClass

const VIEWS: View[] = ['table', 'funding', 'earnings']
/** Rows shown before "Show all". Past it the table is mostly markets with next to no volume. */
const TOP = 50
/** The floor for the open interest filter, in US dollars. */
const OI_FLOOR = 1_000_000
const SESSION_RANK = { open: 0, extended: 1, overnight: 2, weekend: 3, holiday: 4 } as const

/** Runs as the page is parsed: a link to a view shows that view before the scripts load. */
const PICK_VIEW =
  "(function(s){var v=new URLSearchParams(location.search).get('view');if(v==='funding'||v==='earnings')s.parentElement.dataset.view=v})(document.currentScript)"

const viewOf = (asked: string | null): View => (VIEWS.includes(asked as View) ? (asked as View) : 'table')

/**
 * Keeps the view in step with the address after the first paint: a link to
 * `/markets` or `/markets?view=earnings` taken while already on this page does
 * not remount the board. It renders nothing, and sits in its own Suspense
 * boundary so that reading the query does not pull the board out of the static page.
 */
function FollowAddress({ onView }: { onView: (view: View) => void }) {
  const asked = useSearchParams().get('view')
  useLayoutEffect(() => onView(viewOf(asked)), [asked, onView])
  return null
}

/**
 * Markets below the class strip: one control picks the view. The address
 * carries the view (`?view=funding`), so a link lands on the right one. All
 * three views are in the page; a rule in globals.css shows the one in `data-view`.
 */
export function MarketsBoard({
  markets,
  earnings,
  now,
  funding,
  earningsMark,
}: {
  markets: Market[]
  /** Null when the calendar could not be read. */
  earnings: CalendarEvent[] | null
  /** The snapshot time, to tell past events from upcoming ones. */
  now: string
  /** The funding view, rendered on the server. */
  funding: ReactNode
  /** The mark on the earnings card, drawn by the page. */
  earningsMark?: ReactNode
}) {
  const [view, setView] = useState<View>('table')

  // On mount, before paint: the inline script has already shown the asked view, and the control must agree.
  useLayoutEffect(() => setView(viewOf(new URLSearchParams(window.location.search).get('view'))), [])

  const pick = (next: View) => {
    setView(next)
    const url = new URL(window.location.href)
    if (next === 'table') url.searchParams.delete('view')
    else url.searchParams.set('view', next)
    window.history.replaceState(null, '', url)
  }

  return (
    <div data-view={view} suppressHydrationWarning className="views contents">
      <script dangerouslySetInnerHTML={{ __html: PICK_VIEW }} />
      <Suspense fallback={null}>
        <FollowAddress onView={setView} />
      </Suspense>
      <div style={{ '--i': 2 } as CSSProperties} className="enter flex md:col-span-12">
        <Segmented
          label={t.view.label}
          value={view}
          onChange={pick}
          className="max-sm:w-full"
          options={[
            { value: 'table', label: t.view.table },
            { value: 'funding', label: t.view.funding },
            { value: 'earnings', label: t.view.earnings },
          ]}
        />
      </div>
      <div data-panel="table" className="contents">
        <Card i={3} flush className="md:col-span-12" footnote={t.table.footnote} bodyClassName="mt-0">
          <MarketsTable markets={markets} />
        </Card>
      </div>
      <div data-panel="funding" className="contents">
        {funding}
      </div>
      <div data-panel="earnings" className="contents">
        <Card
          title={t.earnings.title}
          lede={t.earnings.lede}
          pictogram={earningsMark}
          footnote={t.earnings.footnote}
          i={3}
          flush
          className="md:col-span-12"
          bodyClassName="mt-4"
        >
          <EarningsTable events={earnings} now={now} />
        </Card>
      </div>
    </div>
  )
}

/** The columns of a markets table. Shared with the short list on Overview, which picks a few by key. */
/** Long positions as a share of all positions in the market, or null with none open. */
const longShareOf = (m: Market) => {
  const n = (m.longs ?? 0) + (m.shorts ?? 0)
  return n > 0 ? (m.longs ?? 0) / n : null
}

export function marketColumns(maxVol: number): Column<Market>[] {
  const c = t.table.cols
  const h = t.table.hints
  return [
    {
      key: 'market',
      header: c.market,
      w: 158,
      sort: (m) => m.symbol,
      cell: (m) => (
        <span className="flex items-center gap-2">
          <span
            aria-hidden="true"
            title={classes[m.class].label}
            className={`size-2 shrink-0 rounded-full ${CLASS_DOT[m.class]}`}
          />
          <Link
            href={marketHref(m.ticker)}
            className="hit text-ink hover:decoration-accent-400 truncate rounded-sm font-semibold underline decoration-transparent decoration-2 underline-offset-4 transition-colors duration-150"
          >
            {m.symbol}
          </Link>
          <span className="sr-only">{classes[m.class].label}</span>
          {m.quote !== 'USD' ? <span className="text-ink-3 text-xs">{m.quote}</span> : null}
        </span>
      ),
    },
    {
      key: 'volume',
      header: c.volume,
      align: 'right',
      w: 132,
      sort: (m) => m.vol24h,
      cell: (m) => (
        <span className="inline-flex items-center gap-3">
          <span aria-hidden="true" className="bg-grey-750 hidden h-1 w-10 rounded-xs sm:flex">
            <span
              className="bg-accent-400/40 border-accent-400 h-full rounded-xs border-r-2"
              style={{ width: `${maxVol ? Math.max(4, (m.vol24h / maxVol) * 100) : 0}%` }}
            />
          </span>
          <span className="w-14 font-medium">{usd(m.vol24h)}</span>
        </span>
      ),
    },
    {
      key: 'volChange',
      header: c.volChange,
      hint: h.volChange,
      align: 'right',
      w: 104,
      sort: (m) => m.vol7dChange,
      cell: (m) =>
        m.vol7dChange == null ? (
          <span className="text-ink-4">{DASH}</span>
        ) : (
          <Delta value={m.vol7dChange} digits={0} variant="plain" className="text-sm" />
        ),
    },
    {
      key: 'oi',
      header: c.oi,
      hint: h.oi,
      align: 'right',
      w: 108,
      sort: (m) => m.oi,
      cell: (m) => usd(m.oi),
    },
    {
      key: 'oiShare',
      header: c.oiShare,
      hint: h.oiShare,
      align: 'right',
      w: 80,
      sort: (m) => m.oiShare,
      cell: (m) => <span className="text-ink-2">{share(m.oiShare, 2)}</span>,
    },
    {
      key: 'price',
      header: c.price,
      hint: h.price,
      align: 'right',
      w: 96,
      sort: (m) => m.price,
      // Always US dollars. The price in the market's own currency is one hover away.
      cell: (m) => (
        <span
          title={
            m.quote !== 'USD'
              ? t.table.local.replace('{value}', price(m.localPrice, m.quote)).replace('{quote}', m.quote)
              : undefined
          }
        >
          {price(m.price)}
        </span>
      ),
    },
    {
      key: 'change',
      header: c.change,
      align: 'right',
      w: 100,
      sort: (m) => m.change24h,
      cell: (m) =>
        m.change24h == null ? (
          <span className="text-ink-4">{DASH}</span>
        ) : (
          <Delta value={m.change24h} digits={2} variant="plain" className="text-sm" />
        ),
    },
    {
      key: 'funding',
      header: c.funding,
      hint: h.funding,
      align: 'right',
      w: 84,
      sort: (m) => (m.fundingPaused ? null : m.fundingApr),
      cell: (m) =>
        m.fundingPaused ? (
          <span className="text-ink-3 text-xs">{t.table.fundingPaused}</span>
        ) : m.fundingApr == null ? (
          <span className="text-ink-4">{DASH}</span>
        ) : (
          pct(m.fundingApr, 1, true)
        ),
    },
    {
      key: 'longShare',
      header: c.longShare,
      hint: h.longShare,
      align: 'right',
      w: 112,
      sort: (m) => longShareOf(m),
      // Accounts, not dollars: the bar splits the positions, the counts are one hover away.
      cell: (m) => {
        const s = longShareOf(m)
        if (s == null) return <span className="text-ink-4">{DASH}</span>
        return (
          <span
            className="inline-flex items-center gap-2"
            title={t.table.longOf.replace('{long}', int(m.longs)).replace('{short}', int(m.shorts))}
          >
            <span aria-hidden="true" className="bg-grey-600 hidden h-1 w-8 overflow-hidden rounded-xs sm:flex">
              <span className="bg-accent-400/70 h-full" style={{ width: `${s * 100}%` }} />
            </span>
            <span className="w-10">{pct(s * 100, 0)}</span>
          </span>
        )
      },
    },
    {
      key: 'net7d',
      header: c.net7d,
      hint: h.net7d,
      align: 'right',
      w: 132,
      sort: (m) => m.net7d,
      cell: (m) => (m.net7d == null ? <span className="text-ink-4">{DASH}</span> : usd(m.net7d, true)),
    },
    {
      key: 'session',
      header: c.session,
      hint: h.session,
      w: 142,
      sort: (m) => (m.sessionNow ? SESSION_RANK[m.sessionNow] : null),
      cell: (m) => <SessionBadge session={m.sessionNow} />,
    },
    {
      key: 'spark',
      header: c.spark,
      align: 'right',
      w: 132,
      cell: (m) => <Spark values={m.vol30d} label={`${m.symbol}: ${c.spark}`} className="ml-auto" />,
    },
  ]
}

/**
 * Live figures flash when they move: price on any move, volume and OI only when the figure shown
 * (three significant digits) changes, since the rolling 24h volume shifts on every update.
 */
const TICKING: Record<string, (n: number) => number> = {
  price: (n) => n,
  volume: (n) => Number(n.toPrecision(3)),
  oi: (n) => Number(n.toPrecision(3)),
}

/** The live table's extra column: the spread, from the feed's best bid and offer. */
const spreadColumn: Column<LiveMarket> = {
  key: 'spread',
  header: t.table.cols.spread,
  hint: t.table.hints.spread,
  align: 'right',
  firstDir: 'asc',
  w: 80,
  sort: (m) => m.spreadBps,
  cell: (m) => (m.spreadBps == null ? <span className="text-ink-4">{DASH}</span> : bps(m.spreadBps)),
}

/** The shared columns with the spread after price, and the live ones wrapped to flash on a move. */
function liveColumns(maxVol: number): Column<LiveMarket>[] {
  const base: Column<LiveMarket>[] = marketColumns(maxVol)
  const at = base.findIndex((c) => c.key === 'price') + 1
  return [...base.slice(0, at), spreadColumn, ...base.slice(at)].map((c) => {
    const shown = TICKING[c.key]
    if (!shown || !c.sort) return c
    // Null until the feed has the market, so the switch from the hourly figure to the live one does not flash.
    const value = (m: LiveMarket) => {
      const v = c.sort!(m)
      return m.live && typeof v === 'number' ? shown(v) : null
    }
    return { ...c, cell: (m, i) => <Tick value={value(m)}>{c.cell(m, i)}</Tick> }
  })
}

/** Every market, sortable by any column, filtered by class and by symbol. Price, spread, volume and OI are live. */
function MarketsTable({ markets: hourly }: { markets: Market[] }) {
  const stats = useLiveStats()
  const markets = useMemo(() => withLive(hourly, stats.byTicker), [hourly, stats])
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const [big, setBig] = useState(false)
  const [all, setAll] = useState(false)
  const maxVol = useMemo(() => Math.max(...markets.map((m) => m.vol24h), 0), [markets])
  const bigCount = useMemo(() => markets.filter((m) => (m.oi ?? 0) > OI_FLOOR).length, [markets])

  const q = query.trim().toLowerCase()
  const rows = useMemo(
    () =>
      markets.filter(
        (m) =>
          (filter === 'all' || m.class === filter) &&
          (!big || (m.oi ?? 0) > OI_FLOOR) &&
          (!q || m.symbol.toLowerCase().includes(q) || m.ticker.toLowerCase().includes(q)),
      ),
    [markets, filter, big, q],
  )
  // A search looks through every market, so its results are never cut short.
  const capped = !all && !q && rows.length > TOP
  const shown = capped ? TOP : rows.length

  // Stable, so the table's sort is not redone on every keystroke in the search.
  const columns = useMemo(() => liveColumns(maxVol), [maxVol])

  const reset = () => {
    setFilter('all')
    setBig(false)
    setQuery('')
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4 sm:p-6">
        <div className="flex min-w-0 flex-1 basis-80 flex-wrap items-center gap-x-6 gap-y-2 pointer-coarse:gap-y-3">
          <Chips
            label={t.table.filterLabel}
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all' as Filter, label: t.table.all, count: markets.length },
              ...CLASS_ORDER.map((cls) => ({
                value: cls as Filter,
                label: classes[cls].label,
                dot: CLASS_DOT[cls],
                count: markets.filter((m) => m.class === cls).length,
              })).filter((o) => o.count > 0),
            ]}
          />
          <Chip label={t.table.big} count={bigCount} pressed={big} onChange={setBig} />
        </div>
        <LiveStatus />
        <p className="num text-ink-3 hidden text-xs whitespace-nowrap 2xl:block" aria-live="polite">
          {t.table.count.replace('{n}', String(shown)).replace('{total}', String(markets.length))}
        </p>
        <SearchInput
          label={t.table.search}
          placeholder={t.table.searchPlaceholder}
          value={query}
          onChange={setQuery}
          className="w-full max-sm:order-first sm:w-56"
        />
      </div>
      <DataTable
        caption={t.table.title}
        columns={columns}
        rows={rows}
        rowKey={(m) => m.ticker}
        initialSort={{ key: 'volume', dir: 'desc' }}
        limit={capped ? TOP : undefined}
        empty={
          <Empty kind="search" action={<Button onClick={reset}>{empty.table.action}</Button>} />
        }
      />
      {!q && rows.length > TOP ? (
        <div className="flex justify-center p-4">
          <Button aria-expanded={all} onClick={() => setAll(!all)}>
            {(all ? t.table.less : t.table.more).replace('{n}', String(all ? TOP : rows.length))}
          </Button>
        </div>
      ) : null}
    </>
  )
}

/** "GME earnings (pre-market)" gives the market and when in the day it reports. */
function parse(title: string) {
  const when = title.match(/\(([^)]+)\)\s*$/)?.[1] ?? null
  return {
    name: title.replace(/\s*earnings.*$/i, ''),
    when: when ? when.charAt(0).toUpperCase() + when.slice(1) : null,
  }
}

/** Earnings on listed markets, soonest first. A report already out is dimmed. */
function EarningsTable({ events, now }: { events: CalendarEvent[] | null; now: string }) {
  const c = t.earnings.cols
  const past = (e: CalendarEvent) => (e.at ? e.at < now : e.date < now.slice(0, 10))
  const dim = (e: CalendarEvent, on: string) => cn(past(e) ? 'text-ink-3' : on)
  const columns: Column<CalendarEvent>[] = [
    {
      key: 'date',
      header: c.date,
      w: 148,
      sort: (e) => e.at ?? `${e.date}T23:59`,
      cell: (e) => <span className={cn('num font-medium', dim(e, 'text-ink'))}>{dateDay(e.date)}</span>,
    },
    {
      key: 'time',
      header: c.time,
      w: 104,
      cell: (e) => <span className={cn('num', dim(e, 'text-ink-2'))}>{e.at ? clock(e.at) : DASH}</span>,
    },
    {
      key: 'market',
      header: c.market,
      w: 128,
      sort: (e) => parse(e.title).name,
      cell: (e) => <span className={cn('font-semibold', dim(e, 'text-ink'))}>{parse(e.title).name}</span>,
    },
    {
      key: 'when',
      header: c.when,
      w: 132,
      cell: (e) => <span className={dim(e, 'text-ink-2')}>{parse(e.title).when ?? DASH}</span>,
    },
    {
      key: 'volume',
      header: c.volume,
      align: 'right',
      w: 124,
      sort: (e) => e.vol24h,
      cell: (e) => <span className={dim(e, 'text-ink')}>{usd(e.vol24h)}</span>,
    },
    {
      key: 'oi',
      header: c.oi,
      align: 'right',
      w: 132,
      sort: (e) => e.oi,
      cell: (e) => <span className={dim(e, 'text-ink')}>{usd(e.oi)}</span>,
    },
  ]
  if (!events) return <Empty />
  if (!events.length) return <Empty kind="none" title={t.earnings.empty.title} body={t.earnings.empty.body} />
  return (
    <DataTable
      caption={t.earnings.title}
      columns={columns}
      rows={events}
      rowKey={(e) => `${e.date}-${e.title}`}
      initialSort={{ key: 'date', dir: 'asc' }}
    />
  )
}
