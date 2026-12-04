import { diagnostics, type Ctx } from './context'
import { holidayMarketFor, sessionAt } from './sessions'
import { buildExecution } from './sections/execution'
import { buildHours } from './sections/hours'
import { buildShare } from './sections/share'
import { buildWeekend } from './sections/weekend'
import { fetchUsdRates } from './sources/fx'
import { fetchTbill } from './sources/fred'
import { poolSettled } from './sources/http'
import {
  fetchCalendar,
  fetchCandles,
  fetchContracts,
  fetchDailyMetrics,
  fetchHolidays,
  fetchLeaderboard,
  fetchRefdata,
  type Candle,
  type RefMarket,
} from './sources/qfex'
import { addDays, dayRange, startOfUtcDay } from './sources/time'
import { round, sig, sum } from './stats'
import type {
  AssetClass,
  CalendarEvent,
  ClassDay,
  ClassTotal,
  DayPoint,
  Funding,
  Market,
  Overview,
  Snapshot,
  Traders,
} from './types'

const CLASSES: AssetClass[] = ['us', 'world', 'index', 'commodity', 'fx']
const CANDLE_CONCURRENCY = 8
const LEADERBOARD_DURATION = '1m'

/**
 * Exchange fee estimate, in basis points of notional, maker plus taker combined.
 * Volume is counted once, and every trade has one maker and one taker, so the
 * rate is (maker + taker). Low = tier 1 (the lowest) for every trade, high = tier 5
 * (the base tier) for every trade. Both are cut by the standard 10% trader rebate.
 * Source: https://docs.qfex.com/qfex/fees.md. FX has no listed rate and uses the index rate.
 */
export const FEE_BPS: Record<AssetClass, { low: number; high: number }> = {
  us: { low: 0 + 1.5, high: 5 + 10 },
  world: { low: 0 + 1.5, high: 5 + 10 },
  index: { low: 0 + 0.6, high: 2 + 5 },
  commodity: { low: 0 + 0.6, high: 2 + 5 },
  fx: { low: 0 + 0.6, high: 2 + 5 },
}
export const FEE_REBATE = 0.1

const classFor = (r: RefMarket): AssetClass => {
  if (r.category === 'INDEX') return 'index'
  if (r.category === 'COMMODITY') return 'commodity'
  if (r.category === 'FX') return 'fx'
  return r.quote === 'USD' ? 'us' : 'world'
}

const warnOn = async <T>(label: string, fn: () => Promise<T>): Promise<T | null> => {
  try {
    return await fn()
  } catch (err) {
    console.warn(`[build] ${label} failed:`, (err as Error).message)
    return null
  }
}

const noteHolidays = async (from: string, to: string) => {
  const h = await warnOn('holidays', () => fetchHolidays(from, to))
  return h ?? new Map<string, Set<string>>()
}

export const buildSnapshot = async (): Promise<Snapshot> => {
  for (const k of Object.keys(diagnostics)) delete diagnostics[k]
  const started = Date.now()
  const now = Date.now()
  const today = new Date(now).toISOString().slice(0, 10)

  // Required inputs: if any of these fail the build fails.
  const [contracts, refdata, fx, dailyRaw, holidays] = await Promise.all([
    fetchContracts(),
    fetchRefdata(),
    fetchUsdRates(),
    fetchDailyMetrics('2026-02-01', addDays(today, 1)),
    noteHolidays(`${today.slice(0, 4)}-01-01`, `${today.slice(0, 4)}-12-31`),
  ])
  diagnostics.fxLive = fx.live

  // Daily series: drop leading empty days and today's partial day.
  const firstVol = dailyRaw.findIndex((r) => r.vol > 0)
  if (firstVol < 0) throw new Error('daily series has no volume')
  const dailyAll = dailyRaw.slice(firstVol).filter((r) => r.d < today)
  const launch = dailyAll[0].d

  const refs = new Map(refdata.map((r) => [r.ticker, r]))
  const classOf = new Map(refdata.map((r) => [r.ticker, classFor(r)]))
  const fxOf = (ticker: string) => fx.rates[refs.get(ticker)?.quote ?? 'USD'] ?? 0

  // Daily candles for every market that ever traded (active, inactive, delisted).
  const histTickers = refdata.map((r) => r.ticker)
  const fromMs = Date.parse(`${launch}T00:00:00Z`)
  const toMs = startOfUtcDay(now)
  const candleRows = await poolSettled(histTickers, CANDLE_CONCURRENCY, (t) => fetchCandles(t, '1DAY', fromMs, toMs))
  const dayCandles = new Map<string, Candle[]>()
  let candleFailures = 0
  histTickers.forEach((t, i) => {
    const rows = candleRows[i]
    if (rows) dayCandles.set(t, rows)
    else candleFailures += 1
  })
  diagnostics.candleFailures = candleFailures
  if (candleFailures > histTickers.length * 0.2) throw new Error(`daily candles failed for ${candleFailures} markets`)

  // Class daily volume from candles, in USD.
  const days = dayRange(launch, addDays(today, -1))
  const classRaw = new Map<string, ClassDay>(days.map((d) => [d, { d, us: 0, world: 0, index: 0, commodity: 0, fx: 0 }]))
  // The DefiLlama-style series adds non-USD markets in their own currency (won, yen, krona).
  // Track that excess so it can be taken out of the daily total.
  const localExcess = new Map<string, number>()
  for (const [ticker, rows] of dayCandles) {
    const cls = classOf.get(ticker)
    const rate = fxOf(ticker)
    if (!cls || !rate) continue
    for (const c of rows) {
      const d = new Date(c.t).toISOString().slice(0, 10)
      const row = classRaw.get(d)
      if (!row) continue
      row[cls] += c.v * rate
      if (rate !== 1) localExcess.set(d, (localExcess.get(d) ?? 0) + c.v * (1 - rate))
    }
  }
  const dayTotal = (r: ClassDay) => r.us + r.world + r.index + r.commodity + r.fx

  // Daily volume: the exchange's own series, minus the local-currency excess.
  const dailyAdj = dailyAll.map((r) => {
    const excess = localExcess.get(r.d) ?? 0
    return { ...r, vol: excess > 0 && excess < r.vol ? r.vol - excess : r.vol }
  })

  // Cross-check before any scaling.
  const gapPct = (a: number, b: number) => (b > 0 ? round(((a - b) / b) * 100, 2) : null)
  const gapOver = (n: number) => {
    const rows = dailyAdj.slice(-n)
    const mine = sum(rows.map((r) => dayTotal(classRaw.get(r.d)!)))
    return gapPct(mine, sum(rows.map((r) => r.vol)))
  }
  const rawRatios = dailyAdj.filter((r) => r.vol > 1e6).map((r) => dayTotal(classRaw.get(r.d)!) / r.vol)
  diagnostics.crossCheck = {
    totalDefillamaRaw: round(sum(dailyAll.map((r) => r.vol))),
    totalDefillamaAdjusted: round(sum(dailyAdj.map((r) => r.vol))),
    totalCandles: round(sum(days.map((d) => dayTotal(classRaw.get(d)!)))),
    candlesVsAdjustedLast7Pct: gapOver(7),
    candlesVsAdjustedLast30Pct: gapOver(30),
    candlesVsAdjustedLast90Pct: gapOver(90),
    daysCompared: rawRatios.length,
    daysWithin1Pct: rawRatios.filter((x) => Math.abs(x - 1) <= 0.01).length,
    daysCandlesAbout10x: rawRatios.filter((x) => x > 5).length,
    firstTenXDay: dailyAdj.find((r) => r.vol > 1e6 && dayTotal(classRaw.get(r.d)!) / r.vol > 5)?.d ?? null,
    lastTenXDay: [...dailyAdj].reverse().find((r) => r.vol > 1e6 && dayTotal(classRaw.get(r.d)!) / r.vol > 5)?.d ?? null,
  }

  // Class split: keep the candle mix but make each day add up to the daily total.
  let scaledDays = 0
  const classDaily: ClassDay[] = dailyAdj.map((r) => {
    const raw = classRaw.get(r.d)!
    const mine = dayTotal(raw)
    const k = mine > 0 && r.vol > 0 && Math.abs(mine / r.vol - 1) > 0.005 ? r.vol / mine : 1
    if (k !== 1) scaledDays += 1
    return {
      d: r.d,
      us: round(raw.us * k),
      world: round(raw.world * k),
      index: round(raw.index * k),
      commodity: round(raw.commodity * k),
      fx: round(raw.fx * k),
    }
  })
  diagnostics.classDailyScaledDays = scaledDays
  // Same issue for open interest: the series carries non-USD markets in local units. Scale it from
  // the first day such a market traded by (converted OI now) / (unconverted OI now).
  const active = contracts.filter((c) => refs.get(c.ticker)?.status === 'ACTIVE')
  const oiRawNow = sum(active.map((c) => c.oi))
  const oiNow = sum(active.map((c) => c.oi * fxOf(c.ticker)))
  const oiFactor = oiRawNow > 0 && oiNow > 0 ? oiNow / oiRawNow : 1
  const firstLocalDay = [...localExcess.keys()].sort()[0] ?? '9999-12-31'
  diagnostics.oiSeries = { oiFactor: round(oiFactor, 4), firstLocalDay }
  const daily: DayPoint[] = dailyAdj.map((r) => ({
    d: r.d,
    vol: round(r.vol),
    oi: round(r.d >= firstLocalDay ? r.oi * oiFactor : r.oi),
  }))

  // Markets.
  const last30 = dayRange(addDays(today, -30), addDays(today, -1))
  const markets: Market[] = []
  for (const c of contracts) {
    const ref = refs.get(c.ticker)
    const cls = classOf.get(c.ticker)
    const rate = fxOf(c.ticker)
    if (!ref || !cls || ref.status !== 'ACTIVE' || !rate || c.price === null) continue
    const byDay = new Map((dayCandles.get(c.ticker) ?? []).map((x) => [new Date(x.t).toISOString().slice(0, 10), x.v]))
    const hm = holidayMarketFor(ref.hours?.tz, cls)
    const apr =
      c.fundingRate === null || !c.fundingIntervalMin
        ? null
        : round(c.fundingRate * (60 / c.fundingIntervalMin) * 24 * 365 * 100, 2)
    markets.push({
      ticker: c.ticker,
      symbol: c.symbol,
      class: cls,
      quote: ref.quote,
      price: sig(c.price * rate),
      change24h: ref.change24hPct === null ? null : round(ref.change24hPct, 2),
      vol24h: round(c.vol24h * rate),
      oi: round(c.oi * rate),
      fundingApr: apr,
      maxLeverage: ref.maxLeverage,
      sessionNow: sessionAt(ref.hours, now, holidays, hm),
      vol30d: last30.map((d) => round((byDay.get(d) ?? 0) * rate)),
    })
  }
  markets.sort((a, b) => b.vol24h - a.vol24h)

  // Class totals.
  const classes: ClassTotal[] = CLASSES.map((cls) => {
    const ms = markets.filter((m) => m.class === cls)
    return {
      class: cls,
      vol24h: sum(ms.map((m) => m.vol24h)),
      oi: sum(ms.map((m) => m.oi)),
      markets: ms.length,
      vol30d: sum(classDaily.slice(-30).map((r) => r[cls])),
    }
  })

  const overview = buildOverview({ now, today, launch, daily, classDaily, markets })

  const ctx: Ctx = { now, today, rates: fx.rates, refs, classOf, holidays, markets, fxOf }

  const [share, hours, weekend, execution, traders, calendar, tbill] = await Promise.all([
    warnOn('share', () => buildShare(ctx, overview, daily)),
    warnOn('hours', () => buildHours(ctx)),
    warnOn('weekend', () => buildWeekend(ctx)),
    warnOn('execution', () => buildExecution(ctx)),
    warnOn('traders', buildTraders),
    warnOn('calendar', () => buildCalendar(ctx)),
    warnOn('tbill', fetchTbill),
  ])

  diagnostics.buildSeconds = round((Date.now() - started) / 1000, 1)
  return {
    asOf: new Date(now).toISOString(),
    overview,
    daily,
    classDaily,
    classes,
    markets,
    share,
    hours,
    weekend,
    execution,
    funding: buildFunding(markets, tbill),
    traders,
    calendar,
  }
}

type OverviewInput = {
  now: number
  today: string
  launch: string
  daily: DayPoint[]
  classDaily: ClassDay[]
  markets: Market[]
}

const buildOverview = ({ now, today, launch, daily, classDaily, markets }: OverviewInput): Overview => {
  const vols = daily.map((r) => r.vol)
  const window = (n: number, back: number) => sum(vols.slice(Math.max(0, vols.length - n - back), vols.length - back))
  const oiOn = (d: string) => daily.find((r) => r.d === d)?.oi ?? null
  const last30 = daily.slice(-30).filter((r) => r.oi > 0)
  const turnover = last30.length ? sum(last30.map((r) => r.vol / r.oi)) / last30.length : null

  const fees = (rows: ClassDay[]) => {
    let low = 0
    let high = 0
    for (const r of rows) {
      for (const cls of CLASSES) {
        low += (r[cls] * FEE_BPS[cls].low) / 1e4
        high += (r[cls] * FEE_BPS[cls].high) / 1e4
      }
    }
    return { low: round(low * (1 - FEE_REBATE)), high: round(high * (1 - FEE_REBATE)) }
  }

  return {
    asOf: new Date(now).toISOString(),
    launch,
    activeMarkets: markets.length,
    vol24h: sum(markets.map((m) => m.vol24h)),
    oi: sum(markets.map((m) => m.oi)),
    cumulativeVolume: sum(vols),
    vol7d: window(7, 0),
    vol7dPrev: window(7, 7),
    vol30d: window(30, 0),
    vol30dPrev: window(30, 30),
    oi7dAgo: oiOn(addDays(today, -7)),
    oi30dAgo: oiOn(addDays(today, -30)),
    turnover30d: turnover === null ? null : round(turnover, 3),
    fees30d: fees(classDaily.slice(-30)),
    feesAllTime: fees(classDaily),
  }
}

const BUCKETS: { label: string; from: number; to: number }[] = [
  { label: 'Below -20%', from: -1e6, to: -20 },
  { label: '-20% to -5%', from: -20, to: -5 },
  { label: '-5% to 0%', from: -5, to: 0 },
  { label: '0% to 5%', from: 0, to: 5 },
  { label: '5% to 20%', from: 5, to: 20 },
  { label: '20% to 50%', from: 20, to: 50 },
  { label: 'Above 50%', from: 50, to: 1e6 },
]

const buildFunding = (markets: Market[], tbill: number | null): Funding | null => {
  const withFunding = markets.filter((m): m is Market & { fundingApr: number } => m.fundingApr !== null)
  if (!withFunding.length) return null
  const oi = sum(withFunding.map((m) => m.oi))
  return {
    buckets: BUCKETS.map((b) => ({
      ...b,
      count: withFunding.filter((m) => m.fundingApr >= b.from && m.fundingApr < b.to).length,
    })),
    oiWeightedApr: oi > 0 ? round(sum(withFunding.map((m) => m.fundingApr * m.oi)) / oi, 2) : null,
    tbill,
  }
}

const buildTraders = async (): Promise<Traders> => {
  const lb = await fetchLeaderboard(LEADERBOARD_DURATION)
  const rows = lb.rows.map((r) => ({
    rank: r.rank,
    name: r.username,
    pnl: round(r.pnl),
    returnPct: r.returnFraction === null ? null : round(r.returnFraction * 100, 2),
    startEquity: round(r.startEquity),
    endEquity: round(r.endEquity),
  }))
  return {
    duration: lb.duration,
    from: lb.start,
    to: lb.end,
    rows,
    totalPnl: sum(rows.map((r) => r.pnl)),
    totalEquity: sum(rows.map((r) => r.endEquity)),
    profitable: rows.filter((r) => r.pnl > 0).length,
  }
}

const MAX_ECONOMIC_ALL = 40
const MAJOR_ECONOMIES = new Set(['US', 'EU', 'GB', 'JP', 'CN', 'CA'])

const buildCalendar = async (ctx: Ctx): Promise<CalendarEvent[]> => {
  const from = ctx.today
  const to = addDays(ctx.today, 14)
  const cal = await fetchCalendar(from, to)
  const byTicker = new Map(ctx.markets.map((m) => [m.ticker, m]))

  const earnings: CalendarEvent[] = []
  for (const e of cal.earnings) {
    const m = byTicker.get(e.symbol)
    if (!m || e.date < ctx.today) continue
    earnings.push({
      date: e.date,
      at: e.atIso,
      kind: 'earnings',
      title: e.title.replace(/ earnings upcoming/, ' earnings'),
      ticker: m.ticker,
      vol24h: m.vol24h,
      oi: m.oi,
    })
  }
  earnings.sort((a, b) => a.date.localeCompare(b.date) || (b.vol24h ?? 0) - (a.vol24h ?? 0))

  const hasImpact = cal.economic.some((e) => e.impact)
  let econ = cal.economic
  if (econ.length >= MAX_ECONOMIC_ALL && hasImpact) econ = econ.filter((e) => e.impact === 'high')
  if (econ.length > MAX_ECONOMIC_ALL) econ = econ.filter((e) => e.country && MAJOR_ECONOMIES.has(e.country))
  const economic: CalendarEvent[] = econ
    .map((e) => ({
      date: e.date,
      at: e.atIso,
      kind: 'economic' as const,
      title: e.name,
      ticker: null,
      vol24h: null,
      oi: null,
    }))
    .sort((a, b) => (a.at ?? a.date).localeCompare(b.at ?? b.date))
  diagnostics.calendar = {
    earningsListed: earnings.length,
    earningsAll: cal.earnings.length,
    economic: economic.length,
    economicAll: cal.economic.length,
    economicStale: cal.economicStale,
  }
  return [...earnings, ...economic].sort(
    (a, b) => a.date.localeCompare(b.date) || (a.at ?? '').localeCompare(b.at ?? '') || (b.vol24h ?? 0) - (a.vol24h ?? 0),
  )
}

