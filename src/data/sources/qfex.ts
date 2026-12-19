import { getJson, HttpError } from './http'

const BASE = 'https://api.qfex.com'

const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

/* ---------- contracts ---------- */

export type Contract = {
  ticker: string
  symbol: string
  /** Quote currency as reported on the contract. */
  quote: string
  price: number | null
  /** QFEX's index price: the reference market while it is open, QFEX's own book while it is shut. */
  index: number | null
  /** 24h volume in quote-currency units. */
  vol24h: number
  /** One-sided open interest in quote-currency units. */
  oi: number
  fundingRate: number | null
  fundingIntervalMin: number | null
}

type RawContract = Record<string, unknown>

export const fetchContracts = async (): Promise<Contract[]> => {
  const res = await getJson<{ data: RawContract[] }>(`${BASE}/md/contracts`)
  return res.data.map((c) => ({
    ticker: String(c.ticker_id),
    symbol: String(c.base_currency),
    quote: String(c.target_currency),
    price: num(c.last_price) ?? num(c.index_price),
    index: num(c.index_price),
    vol24h: num(c.target_volume) ?? 0,
    // open_interest_usd is long plus short. The long side alone is the one-sided figure.
    oi: num(c.long_open_interest_usd) ?? (num(c.open_interest_usd) ?? 0) / 2,
    fundingRate: num(c.funding_rate),
    fundingIntervalMin: num(c.funding_interval_minutes),
  }))
}

/* ---------- refdata ---------- */

export type SessionWindow = { session: string; open: string; close: string }

export type MarketHours = { tz: string } & Partial<Record<string, SessionWindow[] | string>>

export type RefMarket = {
  ticker: string
  symbol: string
  status: 'ACTIVE' | 'INACTIVE' | 'DELISTED'
  category: 'EQUITY' | 'INDEX' | 'COMMODITY' | 'FX'
  quote: string
  change24hPct: number | null
  maxLeverage: number | null
  hours: MarketHours | null
  /** Collateral the market margins in, e.g. 'USDC'. */
  marginAsset: string | null
  /** Smallest price step and size step. */
  tickSize: number | null
  lotSize: number | null
  /** Once open interest passes `oiCapFrom` (quote currency), one account may hold at most `oiCapPct` percent of it. */
  oiCapFrom: number | null
  oiCapPct: number | null
}

export const fetchRefdata = async (): Promise<RefMarket[]> => {
  const res = await getJson<{ data: RawContract[] }>(`${BASE}/refdata`)
  return res.data.map((r) => ({
    ticker: String(r.symbol),
    symbol: String(r.base_asset ?? String(r.symbol).split('-')[0]),
    status: r.status as RefMarket['status'],
    category: r.product_category as RefMarket['category'],
    quote: String(r.quote_asset),
    change24hPct: num(r.price_change_24h),
    maxLeverage: num(r.default_max_leverage),
    hours: (r.market_hours as MarketHours | null | undefined) ?? null,
    marginAsset: r.margin_asset ? String(r.margin_asset) : null,
    tickSize: num(r.tick_size),
    lotSize: num(r.lot_size),
    oiCapFrom: num((r.open_interest_limits as RawContract | undefined)?.concentration_threshold),
    oiCapPct: num((r.open_interest_limits as RawContract | undefined)?.max_participant_pct),
  }))
}

/* ---------- holidays ---------- */

/** Reference market key (e.g. 'us_equities') to a set of 'YYYY-MM-DD' local dates. */
export type Holidays = Map<string, Set<string>>

export const fetchHolidays = async (from: string, to: string): Promise<Holidays> => {
  const res = await getJson<{ holidays: { market: string; date: string }[] | null }>(
    `${BASE}/market-holidays?from=${from}&to=${to}`,
  )
  const out: Holidays = new Map()
  for (const h of res.holidays ?? []) {
    const set = out.get(h.market) ?? new Set<string>()
    set.add(h.date)
    out.set(h.market, set)
  }
  return out
}

/* ---------- DefiLlama-shaped daily series ---------- */

export type DailyRow = { d: string; vol: number; oi: number }

/** Daily volume and end-of-day OI. The interval is in nanoseconds. */
export const fetchDailyMetrics = async (fromDay: string, toDayExclusive: string): Promise<DailyRow[]> => {
  const url = `${BASE}/defillama/metrics?fromISO=${fromDay}T00:00:00Z&toISO=${toDayExclusive}T00:00:00Z&interval=86400000000000`
  const res = await getJson<{ data: { windowStart: string; dailyVolumeUSD: number; openInterestAtEndUSD: number }[] }>(url)
  return res.data.map((r) => ({
    d: r.windowStart.slice(0, 10),
    vol: Number(r.dailyVolumeUSD) || 0,
    // The series is two-sided (long plus short); halve it to match one-sided OI.
    oi: (Number(r.openInterestAtEndUSD) || 0) / 2,
  }))
}

/* ---------- candles ---------- */

export type Candle = {
  /** Start of the candle, ms since epoch. */
  t: number
  o: number
  h: number
  l: number
  c: number
  /** Volume in quote-currency units. */
  v: number
}

export const fetchCandles = async (
  ticker: string,
  resolution: '1DAY' | '1HOUR' | '1MIN',
  fromMs: number,
  toMs: number,
): Promise<Candle[]> => {
  const url = `${BASE}/candles/${encodeURIComponent(ticker)}?resolution=${resolution}&fromISO=${new Date(fromMs).toISOString()}&toISO=${new Date(toMs).toISOString()}`
  const res = await getJson<{ candles: RawContract[] | null }>(url)
  return (res.candles ?? [])
    .map((c) => ({
      t: Date.parse(String(c.startedAt)),
      o: Number(c.open),
      h: Number(c.high),
      l: Number(c.low),
      c: Number(c.close),
      v: Number(c.usdVolume) || 0,
    }))
    .sort((a, b) => a.t - b.t)
}

/* ---------- leaderboard ---------- */

export type RawLeaderboard = {
  duration: string
  start: string
  end: string
  rows: {
    rank: number
    username: string | null
    pnl: number
    returnFraction: number | null
    /** Null since QFEX dropped equity from the public leaderboard (contract 2026-10-30). */
    startEquity: number | null
    endEquity: number | null
  }[]
}

export const fetchLeaderboard = async (duration: string): Promise<RawLeaderboard> => {
  const res = await getJson<{
    duration: string
    start: string
    end: string
    data: {
      rank: number
      account?: { username?: string | null } | null
      pnl: number
      return_percent: number | null
      start_equity?: number
      end_equity?: number
    }[]
  }>(`${BASE}/public/leaderboard?duration=${duration}&sort=absolute`)
  return {
    duration: res.duration,
    start: res.start,
    end: res.end,
    rows: res.data.map((r) => ({
      rank: r.rank,
      // Only the public username is kept. Account and user ids are dropped on purpose.
      username: r.account?.username ?? null,
      pnl: Number(r.pnl),
      returnFraction: num(r.return_percent),
      startEquity: num(r.start_equity),
      endEquity: num(r.end_equity),
    })),
  }
}

/* ---------- calendar ---------- */

export type RawEarnings = { symbol: string; date: string; atIso: string | null; title: string }
export type RawEconomic = { date: string; atIso: string | null; name: string; country: string | null; impact: string | null }

export const fetchCalendar = async (from: string, to: string): Promise<{ earnings: RawEarnings[]; economic: RawEconomic[]; economicStale: boolean; economicFetchedAt: string | null }> => {
  const res = await getJson<{
    earnings: { symbol: string; report_date: string; title: string; metadata?: { release_time?: { at?: string } } }[] | null
    economic: { stale?: boolean; fetchedAt?: string; events?: { date: string; release_at_utc: string | null; name: string; country: string | null; impact: string | null }[] } | null
  }>(`${BASE}/calendar?from=${from}&to=${to}`)
  return {
    earnings: (res.earnings ?? []).map((e) => ({
      symbol: e.symbol,
      date: e.report_date,
      atIso: e.metadata?.release_time?.at ? new Date(e.metadata.release_time.at).toISOString() : null,
      title: e.title,
    })),
    economicStale: Boolean(res.economic?.stale),
    economicFetchedAt: res.economic?.fetchedAt ?? null,
    economic: (res.economic?.events ?? []).map((e) => ({
      date: e.date,
      atIso: e.release_at_utc,
      name: e.name,
      country: e.country,
      impact: e.impact,
    })),
  }
}

/* ---------- recent trades ---------- */

export type RecentTrade = { t: number; side: 'buy' | 'sell'; price: number; size: number }

/**
 * A market's latest trades, newest first: at most 100, QFEX's limit. Side is the side that took
 * liquidity. Unlike the websocket, these carry no execution type, so liquidations are not marked.
 */
export const fetchRecentTrades = async (ticker: string): Promise<RecentTrade[]> => {
  const res = await orEmpty(
    getJson<{ trades: { price: number; quantity: number; aggressor_side: string; time: string }[] | null }>(
      `${BASE}/trades/${encodeURIComponent(ticker)}?limit=100`,
    ).then((r) => ({ data: r.trades })),
  )
  return (res.data ?? [])
    .map((r) => ({ t: Date.parse(r.time), side: r.aggressor_side === 'SELL' ? ('sell' as const) : ('buy' as const), price: Number(r.price), size: Number(r.quantity) }))
    .filter((r) => Number.isFinite(r.t) && r.price > 0 && r.size > 0)
    .sort((a, b) => b.t - a.t)
}

/* ---------- order book ---------- */

export type Book = {
  /** Best first. Price and size, size in base units. Zero-size levels are dropped. */
  bids: [number, number][]
  asks: [number, number][]
}

export const fetchOrderbook = async (ticker: string): Promise<Book> => {
  const res = await getJson<{ bids: [string, string][]; asks: [string, string][] }>(
    `${BASE}/md/orderbook/${encodeURIComponent(ticker)}`,
  )
  const clean = (side: [string, string][]) =>
    side.map(([p, s]) => [Number(p), Number(s)] as [number, number]).filter(([p, s]) => p > 0 && s > 0)
  return {
    bids: clean(res.bids ?? []).sort((a, b) => b[0] - a[0]),
    asks: clean(res.asks ?? []).sort((a, b) => a[0] - b[0]),
  }
}

/* ---------- funding ---------- */

/** Weekly funding accrual windows per ticker, in the market's own time zone. Markets without one are omitted. */
export const fetchFundingSchedules = async (): Promise<Map<string, MarketHours>> => {
  const res = await getJson<{ data: { symbol: string; funding_hours: MarketHours }[] | null }>(`${BASE}/funding-schedules`)
  return new Map((res.data ?? []).map((r) => [r.symbol, r.funding_hours]))
}

/** Funding rate per interval, oldest first. */
export const fetchFundingHistory = async (
  ticker: string,
  intervalMinutes: number,
  fromMs: number,
  toMs: number,
): Promise<{ t: number; rate: number }[]> => {
  const url = `${BASE}/funding/${encodeURIComponent(ticker)}?intervalMinutes=${intervalMinutes}&fromISO=${new Date(fromMs).toISOString()}&toISO=${new Date(toMs).toISOString()}`
  const res = await getJson<{ data: { windowStart: string; rate: number }[] | null }>(url)
  return (res.data ?? [])
    .map((r) => ({ t: Date.parse(r.windowStart), rate: Number(r.rate) }))
    .filter((r) => Number.isFinite(r.rate))
    .sort((a, b) => a.t - b.t)
}

/* ---------- per-market history ---------- */

/** These endpoints answer 404 with an empty body for a market with no rows in the window. */
const orEmpty = async <T>(p: Promise<{ data: T[] | null }>): Promise<{ data: T[] | null }> => {
  try {
    return await p
  } catch (err) {
    if (err instanceof HttpError && err.status === 404) return { data: [] }
    throw err
  }
}

const span = (fromMs: number, toMs: number) => `fromISO=${new Date(fromMs).toISOString()}&toISO=${new Date(toMs).toISOString()}`

/** Open interest per UTC day, in contracts, long plus short (halve it for one-sided). Oldest first. */
export const fetchOiHistory = async (ticker: string, fromMs: number, toMs: number): Promise<{ t: number; oi: number }[]> => {
  const res = await orEmpty(
    getJson<{ data: { windowStart: string; openInterest: number }[] | null }>(
      `${BASE}/open-interest/${encodeURIComponent(ticker)}?intervalMinutes=1440&${span(fromMs, toMs)}`,
    ),
  )
  return (res.data ?? [])
    .map((r) => ({ t: Date.parse(r.windowStart), oi: Number(r.openInterest) }))
    .filter((r) => Number.isFinite(r.oi))
    .sort((a, b) => a.t - b.t)
}

/** Taker buy and sell notional per UTC day, in the market's quote currency. Oldest first. */
export const fetchTakerVolume = async (
  ticker: string,
  fromMs: number,
  toMs: number,
): Promise<{ t: number; buy: number; sell: number }[]> => {
  const res = await orEmpty(
    getJson<{ data: { windowStart: string; takerBuyNotional: number; takerSellNotional: number }[] | null }>(
      `${BASE}/taker-volume/${encodeURIComponent(ticker)}?intervalMinutes=1440&${span(fromMs, toMs)}`,
    ),
  )
  return (res.data ?? [])
    .map((r) => ({ t: Date.parse(r.windowStart), buy: Number(r.takerBuyNotional) || 0, sell: Number(r.takerSellNotional) || 0 }))
    .sort((a, b) => a.t - b.t)
}

/** Accounts holding a long and a short position in the market, per UTC day. Oldest first. */
export const fetchLongShort = async (
  ticker: string,
  fromMs: number,
  toMs: number,
): Promise<{ t: number; long: number; short: number }[]> => {
  const res = await orEmpty(
    getJson<{ data: { windowStart: string; longUsers: number; shortUsers: number }[] | null }>(
      `${BASE}/symbol-long-short/${encodeURIComponent(ticker)}?interval=1d&${span(fromMs, toMs)}`,
    ),
  )
  return (res.data ?? [])
    .map((r) => ({ t: Date.parse(r.windowStart), long: Number(r.longUsers) || 0, short: Number(r.shortUsers) || 0 }))
    .sort((a, b) => a.t - b.t)
}

/**
 * QFEX's index price for the market, hourly. It is QFEX's own estimate of the underlying: it keeps
 * moving while the reference market is shut, so it is not the reference market's last price.
 */
export const fetchIndexHourly = async (ticker: string, fromMs: number, toMs: number): Promise<{ t: number; c: number }[]> => {
  const res = await orEmpty(
    getJson<{ data: { windowStart: string; closePrice: number }[] | null }>(
      `${BASE}/underlier/${encodeURIComponent(ticker)}?interval=1h&${span(fromMs, toMs)}`,
    ),
  )
  return (res.data ?? [])
    .map((r) => ({ t: Date.parse(r.windowStart), c: Number(r.closePrice) }))
    .filter((r) => Number.isFinite(r.c) && r.c > 0)
    .sort((a, b) => a.t - b.t)
}

/* ---------- leverage and position limits ---------- */

export type LeverageTier = { leverage: number; maxPosition: number }

export type Leverage = {
  ticker: string
  /** 'isolated_only' or 'cross_and_isolated'. */
  marginMode: string
  /** The currency the position limits are set in: USD for most markets, the quote currency for some. */
  currency: string
  maxLeverage: number
  /** Largest position at 1x, and at the highest leverage, in `currency`. */
  maxPosition: number
  maxPositionAtMax: number
  /** Largest position allowed at each leverage, lowest leverage first. */
  tiers: LeverageTier[]
}

/** Public leverage tiers and position caps for every market. */
export const fetchLeverage = async (): Promise<Map<string, Leverage>> => {
  const res = await getJson<{ data: RawContract[] | null }>(`${BASE}/leverage`)
  const out = new Map<string, Leverage>()
  for (const r of res.data ?? []) {
    const maxLeverage = num(r.max_leverage)
    const maxPosition = num(r.max_position_notional)
    if (r.risk_limits_available === false || maxLeverage === null || maxPosition === null) continue
    const tiers = (Array.isArray(r.leverage_tiers) ? (r.leverage_tiers as RawContract[]) : [])
      .map((x) => ({ leverage: num(x.leverage), maxPosition: num(x.max_position_notional) }))
      .filter((x): x is LeverageTier => x.leverage !== null && x.maxPosition !== null)
      .sort((a, b) => a.leverage - b.leverage)
    out.set(String(r.symbol), {
      ticker: String(r.symbol),
      marginMode: String(r.margin_mode),
      currency: String(r.position_limit_currency ?? 'USD'),
      maxLeverage,
      maxPosition,
      maxPositionAtMax: num(r.max_position_notional_at_max_leverage) ?? maxPosition,
      tiers,
    })
  }
  return out
}
