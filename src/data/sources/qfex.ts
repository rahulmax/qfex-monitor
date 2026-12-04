import { getJson } from './http'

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
  resolution: '1DAY' | '1HOUR',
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
    startEquity: number
    endEquity: number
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
      start_equity: number
      end_equity: number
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
      startEquity: Number(r.start_equity),
      endEquity: Number(r.end_equity),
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
