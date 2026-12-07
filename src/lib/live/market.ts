import { useEffect, useState, useSyncExternalStore } from 'react'
import { HISTORY_H } from './history'
import { LiveSocket, type SocketStatus } from './socket'

/**
 * One market, live, on two venues: QFEX (its own market-data feed, named-symbol subscriptions, so
 * mark price and stats arrive every second, the top 20 levels of the book every half second, and the
 * price band and funding every few seconds) and trade.xyz
 * (Hyperliquid's public feed). Each stream loads the last HISTORY_H hours of 1-minute candles over
 * HTTP, then keeps the newest candle moving from the feed. Hyperliquid's history is read directly;
 * QFEX's comes through /api/candles, because QFEX's API answers browsers only from qfex.com.
 */

export { HISTORY_H }
/** The page redraws at most this often; the chart takes each candle as it comes. */
const PUBLISH_MS = 250
/** Trades kept for the tape. */
const TRADE_CAP = 50

/** A 1-minute candle; `t` is the minute's start in seconds, as the chart wants it. */
export type Candle = { t: number; o: number; h: number; l: number; c: number }

export type Trade = {
  id: string
  t: number
  side: 'buy' | 'sell'
  price: number
  size: number
  /** A forced close: QFEX marks the trade's execution type LIQUIDATION, and the taker is the account closed out. */
  liquidation: boolean
}

/** Valid candles, oldest first. */
const clean = (rows: Candle[]) => rows.filter((c) => [c.o, c.h, c.l, c.c].every((v) => Number.isFinite(v) && v > 0)).sort((a, b) => a.t - b.t)

/** Price and size, size in base units; best first. */
export type Level = [number, number]

export type QfexView = {
  status: SocketStatus
  mark: number | null
  /** When the mark price was set, ms. */
  markAt: number | null
  index: number | null
  /** True while the index comes from the reference market, false while QFEX sets it from its own book. */
  indexExternal: boolean | null
  bid: number | null
  ask: number | null
  /** Open interest in contracts, both sides counted. */
  oiContracts: number | null
  /** Rolling 24h volume in the quote currency. */
  vol24h: number | null
  /** The top of the book, up to 20 levels a side, best first. */
  bids: Level[]
  asks: Level[]
  /** The price band: QFEX rejects orders priced outside it. */
  bandLow: number | null
  bandHigh: number | null
  /** QFEX's running funding rate for the hour in progress, annualised over the market's funding hours, percent. */
  fundingApr: number | null
  trades: Trade[]
  /** Liquidations since the page opened, and their value in the quote currency. */
  liquidations: number
  liquidatedValue: number
  /** When the feed last said anything about this market, ms. */
  at: number | null
}

export type XyzView = {
  status: SocketStatus
  mark: number | null
  /** Hyperliquid's oracle price for the market. */
  oracle: number | null
  bid: number | null
  ask: number | null
  /** Funding per hour, as a fraction. */
  fundingHourly: number | null
  /** Open interest in base units, one side. */
  oiBase: number | null
  /** 24h notional volume in US dollars. */
  vol24h: number | null
  at: number | null
}

const num = (v: unknown): number | null => {
  const n = typeof v === 'string' ? Number(v) : typeof v === 'number' ? v : NaN
  return Number.isFinite(n) ? n : null
}

/** Latest values for React, published at most every PUBLISH_MS; candles go straight to listeners. */
export abstract class Stream<V extends { status: SocketStatus }> {
  view: V
  candles: Candle[] = []
  /** Set once the history request has finished, whether or not it returned anything. */
  loaded = false
  private listeners = new Set<() => void>()
  private candleListeners = new Set<(c: Candle, replaced: boolean) => void>()
  private resetListeners = new Set<() => void>()
  private draft: V
  private timer: ReturnType<typeof setTimeout> | null = null
  private pending: Candle[] = []
  protected abstract socket: LiveSocket

  constructor(initial: V) {
    this.view = initial
    this.draft = { ...initial }
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => void this.listeners.delete(fn)
  }
  getView = () => this.view

  /** Called for each new or updated candle after the history has loaded. */
  onCandle(fn: (c: Candle, replaced: boolean) => void) {
    this.candleListeners.add(fn)
    return () => void this.candleListeners.delete(fn)
  }
  /** Called when the history has loaded and the whole series should be redrawn. */
  onReset(fn: () => void) {
    this.resetListeners.add(fn)
    return () => void this.resetListeners.delete(fn)
  }

  protected set(patch: Partial<V>) {
    Object.assign(this.draft, patch)
    this.timer ??= setTimeout(() => {
      this.timer = null
      this.view = { ...this.draft }
      for (const fn of this.listeners) fn()
    }, PUBLISH_MS)
  }

  protected status = (status: SocketStatus) => {
    this.draft.status = status
    // Status changes show at once.
    this.view = { ...this.draft }
    for (const fn of this.listeners) fn()
  }

  protected candle(c: Candle) {
    if (!this.loaded) return void this.pending.push(c)
    const last = this.candles[this.candles.length - 1]
    if (last && c.t < last.t) return
    const replaced = last?.t === c.t
    if (replaced) this.candles[this.candles.length - 1] = c
    else this.candles.push(c)
    for (const fn of this.candleListeners) fn(c, replaced)
  }

  protected history(rows: Candle[]) {
    this.candles = clean(rows)
    this.loaded = true
    for (const fn of this.resetListeners) fn()
    // Feed candles that arrived while the history loaded.
    const pending = this.pending
    this.pending = []
    for (const c of pending) this.candle(c)
  }

  /** The last HISTORY_H hours of 1-minute candles. */
  protected abstract fetchHistory(): Promise<Candle[]>
  /** Anything else to load once when the stream starts. */
  protected extras() {}

  private opens = 0
  private backfilling = false

  start() {
    this.socket.start()
    this.extras()
    this.fetchHistory()
      .then((rows) => this.history(rows))
      .catch((err) => {
        console.warn('[market] history failed:', (err as Error).message)
        this.history([])
      })
  }

  /**
   * Call from the socket's onOpen. The first open is the start; any later one is a reconnect (the tab
   * was hidden, or the network dropped), so the minutes missed while closed are fetched again.
   */
  protected opened() {
    if (this.opens++ === 0 || !this.loaded || this.backfilling) return
    this.backfilling = true
    this.fetchHistory()
      .then((rows) => {
        // Fetched candles are the record for their minutes. Older ones (a page open past HISTORY_H)
        // and any that arrived live after the fetch's last minute are kept.
        const byT = new Map(this.candles.map((c) => [c.t, c]))
        for (const c of clean(rows)) byT.set(c.t, c)
        this.candles = [...byT.values()].sort((a, b) => a.t - b.t)
        for (const fn of this.resetListeners) fn()
      })
      // Keep what is drawn; the gap stays until the next reconnect or reload.
      .catch((err) => console.warn('[market] backfill failed:', (err as Error).message))
      .finally(() => {
        this.backfilling = false
      })
  }
  stop() {
    this.socket.stop()
    if (this.timer) clearTimeout(this.timer)
    this.timer = null
  }
}

/** One side of a level2 message, zero sizes dropped, best first. */
function levels(raw: unknown, order: 'asc' | 'desc'): Level[] {
  if (!Array.isArray(raw)) return []
  const out: Level[] = []
  for (const row of raw) {
    const p = num(Array.isArray(row) ? row[0] : null)
    const q = num(Array.isArray(row) ? row[1] : null)
    if (p !== null && q !== null && p > 0 && q > 0) out.push([p, q])
  }
  return out.sort((a, b) => (order === 'asc' ? a[0] - b[0] : b[0] - a[0]))
}

const QFEX_EMPTY: QfexView = {
  status: 'connecting',
  mark: null,
  markAt: null,
  index: null,
  indexExternal: null,
  bid: null,
  ask: null,
  oiContracts: null,
  vol24h: null,
  bids: [],
  asks: [],
  bandLow: null,
  bandHigh: null,
  fundingApr: null,
  trades: [],
  liquidations: 0,
  liquidatedValue: 0,
  at: null,
}

export class QfexStream extends Stream<QfexView> {
  protected socket: LiveSocket
  private trades: Trade[] = []
  // Counted here, not from the published view: two liquidations inside one publish window would
  // otherwise both add to the same old total.
  private liquidations = 0
  private liquidatedValue = 0

  constructor(private readonly ticker: string) {
    super({ ...QFEX_EMPTY })
    this.socket = new LiveSocket({
      url: 'wss://mds.qfex.com/',
      // market_stats arrives every second for a named market; the socket is never quiet that long.
      staleMs: 15_000,
      onStatus: this.status,
      onOpen: (send) => {
        this.opened()
        send({ type: 'subscribe', channels: ['market_stats', 'underlier', 'trade', 'level2', 'minmax_price', 'funding'], symbols: [ticker] })
        send({ type: 'subscribe', channels: ['candle'], symbols: [ticker], intervals: ['1MIN'] })
      },
      onMessage: (m) => this.receive(m),
    })
  }

  // Through this site: QFEX's API answers browsers only from qfex.com.
  protected async fetchHistory() {
    const res = await fetch(`/api/candles/${encodeURIComponent(this.ticker)}`)
    if (!res.ok) throw new Error(`QFEX candles ${res.status}`)
    return ((await res.json()) as { candles: Candle[] }).candles
  }

  // The tape is extra and loads on its own: slow or failed, it never holds up the candles.
  protected extras() {
    this.loadTrades().catch((err: Error) => console.warn('[qfex] recent trades failed:', err.message))
  }

  /** QFEX's last 100 trades, under any that arrived on the socket while they loaded. */
  private async loadTrades() {
    const res = await fetch(`/api/trades/${encodeURIComponent(this.ticker)}`)
    if (!res.ok) throw new Error(`trades ${res.status}`)
    const body = (await res.json()) as { trades: { t: number; side: 'buy' | 'sell'; price: number; size: number }[] }
    // Live trades win where the two overlap: they carry an id and the execution type.
    const before = this.trades.at(-1)?.t ?? Infinity
    const earlier: Trade[] = body.trades
      .filter((r) => r.t < before)
      .map((r, k) => ({ id: `rest-${r.t}-${k}`, t: r.t, side: r.side, price: r.price, size: r.size, liquidation: false }))
    if (!earlier.length) return
    this.trades = [...this.trades, ...earlier].slice(0, TRADE_CAP)
    this.set({ trades: [...this.trades] })
  }

  private receive(m: Record<string, unknown>) {
    if (m.symbol !== this.ticker) return
    const at = Date.now()
    if (m.type === 'market_stats') {
      type Entry = Record<string, unknown>
      const first = (k: string) => (Array.isArray(m[k]) ? (m[k] as Entry[])[0] : undefined)
      const bbo = first('bbos')
      const mark = first('mark_prices')
      this.set({
        at,
        // A BBO entry with an empty side means that side has no orders: show none, not the last quote.
        bid: bbo ? num((bbo.bid as unknown[][] | undefined)?.[0]?.[0]) : this.view.bid,
        ask: bbo ? num((bbo.ask as unknown[][] | undefined)?.[0]?.[0]) : this.view.ask,
        mark: num(mark?.price) ?? this.view.mark,
        markAt: mark ? Date.parse(String(mark.time)) : this.view.markAt,
        oiContracts: num(first('open_interests')?.open_interest) ?? this.view.oiContracts,
        vol24h: num(first('daily_volumes_notional')?.volume) ?? this.view.vol24h,
      })
    } else if (m.type === 'underlier') {
      this.set({ at, index: num(m.price), indexExternal: m.source === 'external' })
    } else if (m.type === 'trade') {
      const price = num(m.price)
      const size = num(m.size)
      const t = Date.parse(String(m.time))
      if (price === null || size === null || !Number.isFinite(t)) return
      this.trades.unshift({
        id: String(m.trade_id ?? `${t}-${price}-${size}`),
        t,
        side: m.side === 'SELL' ? 'sell' : 'buy',
        price,
        size,
        liquidation: m.execution_type === 'LIQUIDATION',
      })
      if (this.trades.length > TRADE_CAP) this.trades.length = TRADE_CAP
      if (this.trades[0].liquidation) {
        this.liquidations += 1
        this.liquidatedValue += price * size
      }
      this.set({ at, trades: [...this.trades], liquidations: this.liquidations, liquidatedValue: this.liquidatedValue })
    } else if (m.type === 'level2') {
      // Each message is the whole top of the book, not a change to it.
      this.set({ at, bids: levels(m.bid, 'desc'), asks: levels(m.ask, 'asc') })
    } else if (m.type === 'minmax_price') {
      this.set({ at, bandLow: num(m.min_price), bandHigh: num(m.max_price) })
    } else if (m.type === 'funding') {
      // A fraction a year, already over the market's funding hours, as the site annualises. The raw rate is rounded to 5 places.
      const apr = num(m.annualised_funding_rate)
      this.set({ at, fundingApr: apr === null ? null : apr * 100 })
    } else if (m.type === 'candle') {
      const t = Date.parse(String(m.start))
      const c = { t: Math.floor(t / 1000), o: Number(m.open), h: Number(m.high), l: Number(m.low), c: Number(m.close) }
      if (Number.isFinite(t) && [c.o, c.h, c.l, c.c].every((v) => Number.isFinite(v) && v > 0)) this.candle(c)
    }
  }
}

const XYZ_EMPTY: XyzView = { status: 'connecting', mark: null, oracle: null, bid: null, ask: null, fundingHourly: null, oiBase: null, vol24h: null, at: null }

export class XyzStream extends Stream<XyzView> {
  protected socket: LiveSocket

  constructor(private readonly coin: string) {
    super({ ...XYZ_EMPTY })
    this.socket = new LiveSocket({
      url: 'wss://api.hyperliquid.xyz/ws',
      staleMs: 20_000,
      // Hyperliquid closes a connection that sends nothing for a minute.
      ping: { msg: { method: 'ping' }, everyMs: 30_000 },
      onStatus: this.status,
      onOpen: (send) => {
        this.opened()
        for (const subscription of [
          { type: 'activeAssetCtx', coin },
          { type: 'bbo', coin },
          { type: 'candle', coin, interval: '1m' },
        ]) {
          send({ method: 'subscribe', subscription })
        }
      },
      onMessage: (m) => this.receive(m),
    })
  }

  protected async fetchHistory() {
    const to = Date.now()
    const res = await fetch('https://api.hyperliquid.xyz/info', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'candleSnapshot', req: { coin: this.coin, interval: '1m', startTime: to - HISTORY_H * 3_600_000, endTime: to } }),
    })
    if (!res.ok) throw new Error(`Hyperliquid candles ${res.status}`)
    const rows = (await res.json()) as { t: number; o: string; h: string; l: string; c: string }[]
    return rows.map((r) => ({ t: Math.floor(r.t / 1000), o: Number(r.o), h: Number(r.h), l: Number(r.l), c: Number(r.c) }))
  }

  private receive(m: Record<string, unknown>) {
    const data = m.data as Record<string, unknown> | undefined
    if (!data) return
    const at = Date.now()
    if (m.channel === 'activeAssetCtx' && data.coin === this.coin) {
      const ctx = data.ctx as Record<string, unknown> | undefined
      if (!ctx) return
      this.set({
        at,
        mark: num(ctx.markPx),
        oracle: num(ctx.oraclePx),
        fundingHourly: num(ctx.funding),
        oiBase: num(ctx.openInterest),
        vol24h: num(ctx.dayNtlVlm),
      })
    } else if (m.channel === 'bbo' && data.coin === this.coin) {
      const levels = data.bbo as ({ px: string } | null)[] | undefined
      this.set({ at, bid: num(levels?.[0]?.px), ask: num(levels?.[1]?.px) })
    } else if (m.channel === 'candle' && data.s === this.coin) {
      const c = { t: Math.floor(Number(data.t) / 1000), o: Number(data.o), h: Number(data.h), l: Number(data.l), c: Number(data.c) }
      if ([c.t, c.o, c.h, c.l, c.c].every((v) => Number.isFinite(v) && v > 0)) this.candle(c)
    }
  }
}

/** A stream for as long as the component is mounted. Null for a null key (no trade.xyz twin). */
export function useStream<S extends Stream<{ status: SocketStatus }>>(key: string | null, make: (key: string) => S): S | null {
  const [stream, setStream] = useState<S | null>(null)
  useEffect(() => {
    if (!key) return setStream(null)
    const s = make(key)
    s.start()
    setStream(s)
    return () => {
      s.stop()
      setStream(null)
    }
    // `make` is a constructor wrapper; the key alone decides the stream.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return stream
}

const noop = () => () => {}

/** The stream's latest values, redrawn at most every PUBLISH_MS. */
export function useView<V extends { status: SocketStatus }>(stream: Stream<V> | null, empty: V): V {
  return useSyncExternalStore(
    stream ? stream.subscribe : noop,
    () => (stream ? stream.view : empty),
    () => empty,
  )
}

export const EMPTY = { qfex: QFEX_EMPTY, xyz: XYZ_EMPTY }

/** A clock that ticks every second, for "updated 2 s ago". Zero until mounted, so server and browser render alike. */
export function useNow(everyMs = 1_000) {
  const [now, setNow] = useState(0)
  useEffect(() => {
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), everyMs)
    return () => clearInterval(id)
  }, [everyMs])
  return now
}
