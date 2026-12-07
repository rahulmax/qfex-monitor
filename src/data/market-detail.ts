import { cachedSection } from './cache'
import { hasReferenceMarket, holidayMarketFor, inWindows, sessionAt, weeklyHours } from './sessions'
import { round } from './stats'
import {
  fetchCandles,
  fetchFundingHistory,
  fetchFundingSchedules,
  fetchHolidays,
  fetchIndexHourly,
  fetchLeverage,
  fetchLongShort,
  fetchOiHistory,
  fetchRefdata,
  type Holidays,
  type Leverage,
  type MarketHours,
  type RefMarket,
} from './sources/qfex'
import { DAY_MS, HOUR_MS, addDays, startOfUtcDay, utcDay } from './sources/time'
import type { AssetClass, MarketDetail, MarketLimits, Span } from './types'

/** QFEX opened on 14 Dec 2025; asking from the start of that month covers every market's whole life. */
const SINCE = Date.parse('2025-12-01T00:00:00Z')
const PREMIUM_DAYS = 30
/** Same cut as the Trading hours page: a gap past this is a bad index print, not a price. */
const BAD_PRINT_BPS = 1000
const AHEAD_DAYS = 8
const MINUTE_MS = 60_000

/** Reference data, schedules, caps and holidays cover every market and change rarely: one shared copy an hour. */
const ONE_HOUR = 3600
const TEN_MINUTES = 600

const refdataAll = () => cachedSection(['detail-refdata', 'v2'], ONE_HOUR, fetchRefdata)
const schedulesAll = () => cachedSection(['detail-schedules'], ONE_HOUR, async () => [...(await fetchFundingSchedules()).entries()])
const leverageAll = () => cachedSection(['detail-leverage'], ONE_HOUR, async () => [...(await fetchLeverage()).entries()])
const holidaysAll = (today: string) =>
  cachedSection(['detail-holidays', today], ONE_HOUR, async () =>
    [...(await fetchHolidays(addDays(today, -35), addDays(today, 10))).entries()].map(([k, v]) => [k, [...v]] as const),
  )

const orNone = async <T>(what: string, p: Promise<T[]>): Promise<T[]> => {
  try {
    return await p
  } catch (err) {
    console.warn(`[detail] ${what} failed:`, (err as Error).message)
    return []
  }
}

/** QFEX's categories as the site's asset classes; only commodity and FX matter for the holiday calendar. */
const classOf = (r: RefMarket): AssetClass =>
  r.category === 'COMMODITY' ? 'commodity' : r.category === 'FX' ? 'fx' : r.category === 'INDEX' ? 'index' : r.quote === 'USD' ? 'us' : 'world'

/** Runs of one state, minute by minute from `from` for `days`. Window edges fall on whole minutes. */
function spans<S>(from: number, days: number, at: (ms: number) => S): Span<S>[] {
  const start = Math.floor(from / MINUTE_MS) * MINUTE_MS
  const end = start + days * DAY_MS
  const out: Span<S>[] = []
  for (let t = start; t < end; t += MINUTE_MS) {
    const state = at(t)
    const last = out[out.length - 1]
    if (last && last.state === state) last.to = t + MINUTE_MS
    else out.push({ from: t, to: t + MINUTE_MS, state })
  }
  return out
}

const limitsOf = (l: Leverage): MarketLimits => ({
  margin: l.marginMode === 'isolated_only' ? 'isolated' : 'cross',
  currency: l.currency,
  maxLeverage: l.maxLeverage,
  maxPosition: l.maxPosition,
  maxPositionAtMax: l.maxPositionAtMax,
  tiers: l.tiers,
})

/**
 * One market's history, caps and calendar, from QFEX's public API. Every series is in the market's
 * quote currency; the page converts. Throws if QFEX does not list the market.
 */
export async function buildMarketDetail(ticker: string): Promise<MarketDetail> {
  const now = Date.now()
  const today = utcDay(now)
  const [refs, schedules, leverage, holidayRows] = await Promise.all([
    refdataAll(),
    schedulesAll(),
    leverageAll(),
    holidaysAll(today).catch(() => null),
  ])
  const ref = refs.find((r) => r.ticker === ticker) ?? null
  if (!ref) throw new Error(`QFEX does not list ${ticker}`)
  const schedule: MarketHours | null = schedules.find(([k]) => k === ticker)?.[1] ?? null
  const lev = leverage.find(([k]) => k === ticker)?.[1] ?? null
  const holidays: Holidays | null = holidayRows ? new Map(holidayRows.map(([k, v]) => [k, new Set(v)])) : null

  const premiumFrom = startOfUtcDay(now) - PREMIUM_DAYS * DAY_MS
  const history = await cachedSection(['detail-history', ticker], TEN_MINUTES, async () => {
    // One missing series leaves its tab empty rather than failing the page.
    const [funding, oi, holders, hourly, index, daily] = await Promise.all([
      orNone('funding', fetchFundingHistory(ticker, 60, SINCE, now)),
      orNone('open interest', fetchOiHistory(ticker, SINCE, now)),
      orNone('holders', fetchLongShort(ticker, SINCE, now)),
      orNone('hourly candles', fetchCandles(ticker, '1HOUR', premiumFrom, now)),
      orNone('index', fetchIndexHourly(ticker, premiumFrom, now)),
      orNone('daily candles', fetchCandles(ticker, '1DAY', SINCE, now)),
    ])
    return { funding, oi, holders, hourly, index, daily }
  })

  // Funding: the mean of the hours funding ran each day, annualised over the hours it runs a week.
  // Paused hours come back as a zero rate; they are not part of the mean.
  const hoursPerWeek = schedule ? weeklyHours(schedule) : 168
  const byDay = new Map<number, number[]>()
  for (const r of history.funding) {
    if (schedule && !inWindows(schedule, r.t)) continue
    const d = startOfUtcDay(r.t)
    const list = byDay.get(d) ?? []
    list.push(r.rate)
    byDay.set(d, list)
  }
  const funding = [...byDay.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([t, rates]) => ({ t, apr: round((rates.reduce((a, b) => a + b, 0) / rates.length) * hoursPerWeek * (365 / 7) * 100, 2) }))

  // Open interest: QFEX counts contracts on both sides. Half of it at the day's closing price is the one-sided value.
  const closeOn = new Map(history.daily.map((c) => [startOfUtcDay(c.t), c.c]))
  const oi = history.oi.flatMap((r) => {
    const d = startOfUtcDay(r.t)
    const close = closeOn.get(d)
    return close ? [{ t: d, oi: round((r.oi / 2) * close) }] : []
  })

  const holders = history.holders.map((r) => ({ t: startOfUtcDay(r.t), long: r.long, short: r.short }))

  // Premium: the hour's last trade against the index at the same hour, labelled with the session at mid-hour.
  const refHours = ref.hours && hasReferenceMarket(ref.hours) ? ref.hours : null
  const hm = refHours ? holidayMarketFor(refHours.tz, classOf(ref)) : null
  const indexAt = new Map(history.index.map((x) => [x.t, x.c]))
  const premium = history.hourly.flatMap((c) => {
    const idx = indexAt.get(c.t)
    if (!idx || c.v <= 0) return []
    const bps = (c.c / idx - 1) * 1e4
    if (Math.abs(bps) > BAD_PRINT_BPS) return []
    return [{ t: c.t, bps: round(bps, 2), session: refHours ? sessionAt(refHours, c.t + HOUR_MS / 2, holidays, hm) : null }]
  })

  const hourly = history.hourly.filter((c) => c.t >= now - 25 * HOUR_MS).map((c) => ({ t: c.t, o: c.o, h: c.h, l: c.l, c: c.c }))

  return {
    ticker,
    asOf: new Date(now).toISOString(),
    hourly,
    funding,
    oi,
    holders,
    premium,
    limits: lev ? limitsOf(lev) : null,
    contract: { marginAsset: ref.marginAsset, tickSize: ref.tickSize, lotSize: ref.lotSize, oiCapFrom: ref.oiCapFrom, oiCapPct: ref.oiCapPct },
    fundingHoursPerWeek: round(hoursPerWeek, 2),
    funding8d: schedule ? spans(now, AHEAD_DAYS, (t) => (inWindows(schedule, t) ? 'on' : 'paused')) : null,
    sessions8d: refHours ? spans(now, AHEAD_DAYS, (t) => sessionAt(refHours, t, holidays, hm) ?? 'open') : null,
    tz: refHours?.tz ?? null,
    // The first day any series has. Open interest history starts later than funding for the early markets.
    listed: [funding[0]?.t, oi[0]?.t, history.daily[0]?.t].reduce<number | null>((a, t) => (t != null && (a == null || t < a) ? t : a), null),
  }
}

