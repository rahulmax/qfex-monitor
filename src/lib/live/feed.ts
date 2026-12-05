import { useEffect, useSyncExternalStore } from 'react'

/*
 * QFEX's public market-data websocket, shared by every live part of the page.
 * One connection; a channel is subscribed while at least one mounted component
 * asks for it. The connection closes while the tab is hidden and reopens when it
 * is shown, and it reconnects with backoff when it drops or goes quiet.
 * Docs: https://docs.qfex.com/websocket/channels/mds/market_stats.md
 */

const URL = 'wss://mds.qfex.com/'
/** market_stats arrives about every 5 s. Quiet for this long means the connection is stuck. */
const STALE_MS = 20_000
const BACKOFF_MS = [1_000, 2_000, 5_000, 10_000, 30_000]
/** The index stream sends about 200 messages a second across all markets; the page redraws at most this often. */
const INDEX_PUBLISH_MS = 1_000
const TRADE_PUBLISH_MS = 250
/** Trades kept in memory: enough for five busy minutes. */
const TRADE_CAP = 5_000
/** Index readings kept per market, to line one up with the time of a mark price. */
const INDEX_HISTORY = 12

export type Channel = 'market_stats' | 'underlier' | 'trade'
export type FeedStatus = 'connecting' | 'live' | 'reconnecting' | 'paused'

/** One market's latest values, in the market's own currency (`quote`). */
export type LiveStats = {
  mark: number | null
  bid: number | null
  ask: number | null
  /** Rolling 24-hour volume, in the quote currency. */
  vol24h: number | null
  /** Open interest in contracts, both sides counted. */
  oiContracts: number | null
}

export type IndexReading = { t: number; price: number; external: boolean }

export type LiveTrade = {
  id: string
  t: number
  ticker: string
  side: 'buy' | 'sell'
  price: number
  size: number
}

type StatsView = { at: number; markTimes: Map<string, number>; byTicker: Map<string, LiveStats> }
type IndexView = { at: number; byTicker: Map<string, IndexReading[]> }
type TradesView = { at: number; list: LiveTrade[] }

const num = (v: unknown): number | null => {
  const n = typeof v === 'string' ? Number(v) : typeof v === 'number' ? v : NaN
  return Number.isFinite(n) ? n : null
}

const EMPTY_STATS: StatsView = { at: 0, markTimes: new Map(), byTicker: new Map() }
const EMPTY_INDEX: IndexView = { at: 0, byTicker: new Map() }
const EMPTY_TRADES: TradesView = { at: 0, list: [] }

class Feed {
  status: FeedStatus = 'connecting'
  stats: StatsView = EMPTY_STATS
  index: IndexView = EMPTY_INDEX
  trades: TradesView = EMPTY_TRADES

  private ws: WebSocket | null = null
  private wanted = new Map<Channel, number>()
  private listeners = new Set<() => void>()
  private attempt = 0
  private retry: ReturnType<typeof setTimeout> | null = null
  private watchdog: ReturnType<typeof setInterval> | null = null
  private lastMessage = 0
  private indexLive = new Map<string, IndexReading[]>()
  private tradeLive: LiveTrade[] = []
  private indexTimer: ReturnType<typeof setTimeout> | null = null
  private tradeTimer: ReturnType<typeof setTimeout> | null = null
  private onVisibility = () => (document.hidden ? this.pause() : this.open())

  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => {
      this.listeners.delete(fn)
    }
  }

  private emit() {
    for (const fn of this.listeners) fn()
  }

  private setStatus(next: FeedStatus) {
    if (this.status === next) return
    this.status = next
    this.emit()
  }

  want(channel: Channel) {
    const n = this.wanted.get(channel) ?? 0
    this.wanted.set(channel, n + 1)
    if (this.wanted.size === 1 && n === 0) {
      document.addEventListener('visibilitychange', this.onVisibility)
      if (!document.hidden) this.open()
      else this.setStatus('paused')
    } else if (n === 0) this.send('subscribe', [channel])
  }

  release(channel: Channel) {
    const n = (this.wanted.get(channel) ?? 0) - 1
    if (n > 0) return void this.wanted.set(channel, n)
    this.wanted.delete(channel)
    this.send('unsubscribe', [channel])
    // Trades are only counted from when the page asked for them, so a page opened later starts fresh.
    if (channel === 'trade') {
      this.tradeLive = []
      this.trades = EMPTY_TRADES
    }
    if (this.wanted.size === 0) {
      document.removeEventListener('visibilitychange', this.onVisibility)
      this.close()
      this.attempt = 0
      this.setStatus('connecting')
    }
  }

  private send(type: 'subscribe' | 'unsubscribe', channels: Channel[]) {
    if (this.ws?.readyState === WebSocket.OPEN && channels.length) {
      this.ws.send(JSON.stringify({ type, channels, symbols: ['*'] }))
    }
  }

  private open() {
    if (this.ws || this.wanted.size === 0) return
    if (this.retry) clearTimeout(this.retry)
    this.retry = null
    this.setStatus(this.attempt === 0 ? 'connecting' : 'reconnecting')
    const ws = new WebSocket(URL)
    this.ws = ws
    ws.onopen = () => {
      this.lastMessage = Date.now()
      this.send('subscribe', [...this.wanted.keys()])
    }
    ws.onmessage = (e) => this.receive(e.data)
    ws.onclose = () => {
      if (this.ws !== ws) return
      this.ws = null
      this.stopWatchdog()
      if (this.wanted.size && !document.hidden) this.later()
    }
    ws.onerror = () => ws.close()
    this.startWatchdog()
  }

  private later() {
    this.setStatus('reconnecting')
    const wait = BACKOFF_MS[Math.min(this.attempt, BACKOFF_MS.length - 1)]
    this.attempt += 1
    this.retry = setTimeout(() => this.open(), wait)
  }

  private pause() {
    this.close()
    this.setStatus('paused')
  }

  private close() {
    if (this.retry) clearTimeout(this.retry)
    this.retry = null
    this.stopWatchdog()
    const ws = this.ws
    this.ws = null
    if (ws) {
      ws.onclose = null
      ws.close()
    }
  }

  private startWatchdog() {
    this.stopWatchdog()
    this.watchdog = setInterval(() => {
      if (this.ws && Date.now() - this.lastMessage > STALE_MS) {
        this.close()
        this.later()
      }
    }, 5_000)
  }

  private stopWatchdog() {
    if (this.watchdog) clearInterval(this.watchdog)
    this.watchdog = null
  }

  private receive(raw: unknown) {
    if (typeof raw !== 'string') return
    let m: Record<string, unknown>
    try {
      m = JSON.parse(raw)
    } catch {
      return
    }
    this.lastMessage = Date.now()
    if (m.type === 'market_stats') this.onStats(m)
    else if (m.type === 'underlier') this.onIndex(m)
    else if (m.type === 'trade') this.onTrade(m)
    else return
    if (this.status !== 'live') {
      this.attempt = 0
      this.setStatus('live')
    }
  }

  private onStats(m: Record<string, unknown>) {
    const byTicker = new Map<string, LiveStats>()
    const markTimes = new Map<string, number>()
    const row = (s: string) => {
      let r = byTicker.get(s)
      if (!r) byTicker.set(s, (r = { mark: null, bid: null, ask: null, vol24h: null, oiContracts: null }))
      return r
    }
    type Entry = Record<string, unknown> & { symbol?: string }
    const list = (k: string) => (Array.isArray(m[k]) ? (m[k] as Entry[]) : []).filter((e) => typeof e.symbol === 'string')
    for (const e of list('bbos')) {
      const r = row(e.symbol!)
      r.bid = num((e.bid as unknown[][] | undefined)?.[0]?.[0])
      r.ask = num((e.ask as unknown[][] | undefined)?.[0]?.[0])
    }
    for (const e of list('mark_prices')) {
      row(e.symbol!).mark = num(e.price)
      const t = Date.parse(String(e.time))
      if (Number.isFinite(t)) markTimes.set(e.symbol!, t)
    }
    for (const e of list('open_interests')) row(e.symbol!).oiContracts = num(e.open_interest)
    for (const e of list('daily_volumes_notional')) row(e.symbol!).vol24h = num(e.volume)
    this.stats = { at: Date.now(), markTimes, byTicker }
    this.emit()
  }

  private onIndex(m: Record<string, unknown>) {
    const s = m.symbol
    const price = num(m.price)
    const t = Date.parse(String(m.time))
    if (typeof s !== 'string' || price === null || !Number.isFinite(t)) return
    const list = this.indexLive.get(s) ?? []
    list.push({ t, price, external: m.source === 'external' })
    if (list.length > INDEX_HISTORY) list.shift()
    this.indexLive.set(s, list)
    this.indexTimer ??= setTimeout(() => {
      this.indexTimer = null
      this.index = { at: Date.now(), byTicker: new Map([...this.indexLive].map(([k, v]) => [k, [...v]])) }
      this.emit()
    }, INDEX_PUBLISH_MS)
  }

  private onTrade(m: Record<string, unknown>) {
    const price = num(m.price)
    const size = num(m.size)
    const t = Date.parse(String(m.time))
    if (typeof m.symbol !== 'string' || price === null || size === null || !Number.isFinite(t)) return
    this.tradeLive.unshift({
      id: String(m.trade_id ?? `${m.symbol}-${t}-${price}-${size}`),
      t,
      ticker: m.symbol,
      side: m.side === 'SELL' ? 'sell' : 'buy',
      price,
      size,
    })
    if (this.tradeLive.length > TRADE_CAP) this.tradeLive.length = TRADE_CAP
    this.tradeTimer ??= setTimeout(() => {
      this.tradeTimer = null
      this.trades = { at: Date.now(), list: [...this.tradeLive] }
      this.emit()
    }, TRADE_PUBLISH_MS)
  }
}

let feed: Feed | null = null
const getFeed = () => (feed ??= new Feed())

/** Subscribe to a channel for as long as the calling component is mounted. */
function useChannel(channel: Channel) {
  useEffect(() => {
    const f = getFeed()
    f.want(channel)
    return () => f.release(channel)
  }, [channel])
}

const noop = () => () => {}

function useFeedValue<T>(pick: (f: Feed) => T, server: T): T {
  return useSyncExternalStore(
    typeof window === 'undefined' ? noop : (fn) => getFeed().subscribe(fn),
    () => pick(getFeed()),
    () => server,
  )
}

export function useFeedStatus(): FeedStatus {
  return useFeedValue((f) => f.status, 'connecting')
}

/** Best bid and offer, mark price, 24h volume and open interest for every market, about every 5 s. */
export function useLiveStats(): StatsView {
  useChannel('market_stats')
  return useFeedValue((f) => f.stats, EMPTY_STATS)
}

/** Index prices for every market, redrawn once a second. */
export function useLiveIndex(): IndexView {
  useChannel('underlier')
  return useFeedValue((f) => f.index, EMPTY_INDEX)
}

/** Public trades across all markets, newest first. */
export function useLiveTrades(): TradesView {
  useChannel('trade')
  return useFeedValue((f) => f.trades, EMPTY_TRADES)
}

/** The index reading closest in time to `t`. */
export function indexAt(readings: IndexReading[] | undefined, t: number | undefined): IndexReading | null {
  if (!readings?.length) return null
  if (t === undefined) return readings[readings.length - 1]
  let best = readings[0]
  for (const r of readings) if (Math.abs(r.t - t) < Math.abs(best.t - t)) best = r
  return best
}
