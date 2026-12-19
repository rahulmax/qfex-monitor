import { diagnostics, type Ctx } from './context'
import { runBuild } from './scope'
import { fetchXyz } from './sources/hyperliquid'
import { cachedSection, SIX_HOURS } from './cache'
import { hasReferenceMarket, holidayMarketFor, inWindows, sessionAt, weeklyHours } from './sessions'
import { buildExecution } from './sections/execution'
import { buildFlows } from './sections/flows'
import { buildHours } from './sections/hours'
import { buildPremium } from './sections/premium'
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
  fetchFundingHistory,
  fetchFundingSchedules,
  fetchHolidays,
  fetchLeaderboard,
  fetchOiHistory,
  fetchRefdata,
  type Candle,
  type RefMarket,
} from './sources/qfex'
import { addDays, dayRange, DAY_MS, startOfUtcDay } from './sources/time'
import { round, sig, sum } from './stats'
import type {
  AssetClass,
  CalendarEvent,
  CalendarMeta,
  ListingDay,
  Milestone,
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

/** Below this much volume in the earlier week a percent change is noise. */
const MIN_PREV_WEEK_VOL = 250_000

export const classFor = (r: RefMarket): AssetClass => {
  if (r.category === 'INDEX') return 'index'
  if (r.category === 'COMMODITY') return 'commodity'
  if (r.category === 'FX') return 'fx'
  return r.quote === 'USD' ? 'us' : 'world'
}

/** Percent shares to one decimal that add up to exactly 100.0 (largest remainder). */
const percentShares = (values: number[]): number[] => {
  const total = sum(values)
  if (total <= 0) return values.map(() => 0)
  const raw = values.map((v) => (v / total) * 1000)
  const floors = raw.map(Math.floor)
  let left = 1000 - sum(floors)
  const order = raw.map((r, i) => ({ i, rem: r - floors[i] })).sort((a, b) => b.rem - a.rem)
  for (const o of order) {
    if (left <= 0) break
    floors[o.i] += 1
    left -= 1
  }
  return floors.map((f) => f / 10)
}

const pctChange = (now: number | null, then: number | null): number | null =>
  now === null || then === null || then <= 0 ? null : round(((now - then) / then) * 100, 1)

/** The notes of the most recent finished build, for the snapshot script's report. */
export let lastDiagnostics: Record<string, unknown> = {}

/** Each section gets this long from when it starts; a slower one becomes null and is filled from the committed snapshot. */
const SECTION_DEADLINE_MS = 70_000

const withDeadline = <T>(label: string, ms: number, fn: () => Promise<T>): Promise<T> => {
  let timer: ReturnType<typeof setTimeout> | undefined
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} over its ${ms / 1000} s deadline`)), ms)
  })
  return Promise.race([fn(), late]).finally(() => clearTimeout(timer))
}

/** Rows whose date falls in the `n` days ending `back` days before the latest row's date. Selected by date, not position. */
const lastDays = <T extends { d: string }>(rows: T[], n: number, back = 0): T[] => {
  if (!rows.length) return []
  const end = addDays(rows[rows.length - 1].d, -back)
  const start = addDays(end, -(n - 1))
  return rows.filter((r) => r.d >= start && r.d <= end)
}

const section = <T>(label: string, fn: () => Promise<T>) => warnOn(label, () => withDeadline(label, SECTION_DEADLINE_MS, fn))

const warnOn = async <T>(label: string, fn: () => Promise<T>): Promise<T | null> => {
  try {
    return await fn()
  } catch (err) {
    console.warn(`[build] ${label} failed:`, (err as Error).message)
    return null
  }
}

/**
 * One live build. With `budgetMs`, the build is cancelled when the budget runs out: its requests are
 * aborted and the promise rejects, so an overrun cannot keep running behind the next build.
 */
export const buildSnapshot = (opts: { budgetMs?: number } = {}): Promise<Snapshot> =>
  runBuild(async (abort) => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const overBudget = new Promise<never>((_, reject) => {
      if (opts.budgetMs) {
        timer = setTimeout(() => {
          abort()
          reject(new Error('live build over budget'))
        }, opts.budgetMs)
      }
    })
    try {
      return await Promise.race([buildNow(), overBudget])
    } finally {
      clearTimeout(timer)
    }
  })

const buildNow = async (): Promise<Snapshot> => {
  const started = Date.now()
  const now = Date.now()
  const today = new Date(now).toISOString().slice(0, 10)

  // Contracts, reference data, FX and the daily series are required: if any fails the build fails.
  // Holidays, funding schedules and trade.xyz assets are optional, and what depends on them goes
  // null (not wrong) when they are missing; the committed snapshot then fills those sections.
  const [contracts, refdata, fx, dailyRaw, holidaysRaw, schedules, xyz] = await Promise.all([
    fetchContracts(),
    fetchRefdata(),
    fetchUsdRates(),
    fetchDailyMetrics('2026-02-01', addDays(today, 1)),
    // Covers every lookback (28 days of hours, 12 weekends) and the days ahead, across year ends.
    warnOn('holidays', () => fetchHolidays(addDays(today, -130), addDays(today, 30))),
    warnOn('funding schedules', fetchFundingSchedules),
    warnOn('trade.xyz assets', fetchXyz),
  ])
  diagnostics.fxLive = fx.live
  const holidaysOk = holidaysRaw !== null
  const holidays = holidaysRaw ?? new Map<string, Set<string>>()
  if (!holidaysOk) diagnostics.holidays = 'missing: hours and weekend are left out'
  if (schedules === null) diagnostics.fundingSchedules = 'missing: funding APR is left out'

  // Daily series: drop leading empty days and today's partial day.
  const firstVol = dailyRaw.findIndex((r) => r.vol > 0)
  if (firstVol < 0) throw new Error('daily series has no volume')
  const dailyAll = dailyRaw.slice(firstVol).filter((r) => r.d < today)
  const launch = dailyAll[0].d

  const refs = new Map(refdata.map((r) => [r.ticker, r]))
  const classOf = new Map(refdata.map((r) => [r.ticker, classFor(r)]))
  const fxOf = (ticker: string) => fx.rates[refs.get(ticker)?.quote ?? 'USD'] ?? 0
  // A market whose currency has no rate cannot be converted. Leave it out loudly, and refuse to
  // publish if what is left out is a meaningful part of open interest.
  const noRate = contracts.filter((c) => refs.get(c.ticker)?.status === 'ACTIVE' && !fxOf(c.ticker))
  if (noRate.length) {
    const skippedOi = sum(noRate.map((c) => c.oi))
    const totalContractOi = sum(contracts.map((c) => c.oi))
    diagnostics.skippedNoFxRate = { tickers: noRate.map((c) => c.ticker), oiLocal: round(skippedOi) }
    if (totalContractOi > 0 && skippedOi / totalContractOi > 0.01) {
      throw new Error(`no FX rate for markets holding ${round((skippedOi / totalContractOi) * 100, 1)}% of open interest`)
    }
  }

  // Daily candles for every market that ever traded (active, inactive, delisted).
  const histTickers = refdata.map((r) => r.ticker)
  const fromMs = Date.parse(`${launch}T00:00:00Z`)
  const toMs = startOfUtcDay(now)
  const fetchDay = (t: string) =>
    cachedSection(['qfex-1d', t, launch, today], SIX_HOURS, () => fetchCandles(t, '1DAY', fromMs, toMs))
  const candleRows = await poolSettled(histTickers, CANDLE_CONCURRENCY, fetchDay)
  // One more try for the ones that failed, then accept only a handful of misses.
  const failedIdx = candleRows.flatMap((r, i) => (r ? [] : [i]))
  const retried = await poolSettled(failedIdx, CANDLE_CONCURRENCY, (i) => fetchDay(histTickers[i]))
  failedIdx.forEach((i, k) => {
    candleRows[i] = retried[k]
  })
  const dayCandles = new Map<string, Candle[]>()
  const candleMissing: string[] = []
  histTickers.forEach((t, i) => {
    const rows = candleRows[i]
    if (rows) dayCandles.set(t, rows)
    else candleMissing.push(t)
  })
  diagnostics.candleFailures = candleMissing.length
  if (candleMissing.length) diagnostics.candleMissing = candleMissing
  if (candleMissing.length > Math.max(2, Math.ceil(histTickers.length * 0.02))) {
    throw new Error(`daily candles failed for ${candleMissing.length} markets`)
  }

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

  // Daily volume: the exchange's own series, minus the local-currency excess. On the days the candles
  // run 10x the series, the candle-based excess is 10x too big as well, so it is scaled down first.
  let excessRemoved = 0
  const dailyAdj = dailyAll.map((r) => {
    let excess = localExcess.get(r.d) ?? 0
    // On the days candles run about 10x the series, the candle-based excess is inflated by the same
    // factor, so bring it down by series / candle volume.
    const candleTotal = dayTotal(classRaw.get(r.d)!)
    if (r.vol > 1e6 && candleTotal / r.vol > 5) excess *= r.vol / candleTotal
    if (excess > 0 && excess < r.vol) {
      excessRemoved += excess
      return { ...r, vol: r.vol - excess }
    }
    return r
  })

  // Cross-check before any scaling.
  const gapPct = (a: number, b: number) => (b > 0 ? round(((a - b) / b) * 100, 2) : null)
  const gapOver = (n: number) => {
    const rows = lastDays(dailyAdj, n)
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
  // Same issue for open interest: the series adds non-USD markets in their own currency. Each such
  // market's own history (contracts, priced at that day's close, as the positioning section does) says
  // how much it added on each day, so that part alone is swapped for US dollars. The rest of the series
  // is left as the exchange reports it. Flows reads the same histories and gets them from the cache.
  const active = contracts.filter((c) => refs.get(c.ticker)?.status === 'ACTIVE')
  const oiRawNow = sum(active.map((c) => c.oi))
  const oiNow = sum(active.map((c) => c.oi * fxOf(c.ticker)))
  const oiFactor = oiRawNow > 0 && oiNow > 0 ? oiNow / oiRawNow : 1
  const firstLocalDay = [...localExcess.keys()].sort()[0] ?? '9999-12-31'
  const localTickers = [...dayCandles]
    .filter(([t, rows]) => fxOf(t) > 0 && fxOf(t) !== 1 && rows.some((c) => c.v > 0))
    .map(([t]) => t)
  const oiToMs = Date.parse(`${addDays(today, 1)}T00:00:00Z`)
  const localOi = await poolSettled(localTickers, CANDLE_CONCURRENCY, (t) =>
    cachedSection(['qfex-oi-1d', t, launch, today], SIX_HOURS, () => fetchOiHistory(t, fromMs, oiToMs)),
  )
  const oiFixMissing = localTickers.filter((_, i) => localOi[i] === null)
  const oiFix = new Map<string, number>()
  localTickers.forEach((t, i) => {
    const rows = localOi[i]
    if (!rows) return
    const rate = fxOf(t)
    const closeOn = new Map(
      (dayCandles.get(t) ?? []).map((c) => [new Date(c.t).toISOString().slice(0, 10), c.c]),
    )
    const oiOn = new Map(rows.map((x) => [new Date(x.t).toISOString().slice(0, 10), x.oi]))
    let close: number | null = null
    for (const d of days) {
      close = closeOn.get(d) ?? close
      const n = oiOn.get(d)
      if (n === undefined || close === null || n <= 0) continue
      oiFix.set(d, (oiFix.get(d) ?? 0) + (n / 2) * close * (rate - 1))
    }
  })
  // Without every non-USD market's history, fall back to one factor from today's mix: right for
  // recent days, rougher further back as the mix changes. Diagnostics say which was used.
  const perMarket = oiFixMissing.length === 0
  const oiOf = (r: { d: string; oi: number }) => {
    if (!perMarket) return r.d >= firstLocalDay ? r.oi * oiFactor : r.oi
    const fixed = r.oi + (oiFix.get(r.d) ?? 0)
    return fixed > 0 ? fixed : r.oi * oiFactor
  }
  const factorGap = dailyAdj
    .filter((r) => r.d >= firstLocalDay && r.oi > 0)
    .map((r) => ({ d: r.d, pct: ((r.oi * oiFactor) / oiOf(r) - 1) * 100 }))
  const worst = factorGap.reduce<{ d: string; pct: number } | null>(
    (a, x) => (!a || Math.abs(x.pct) > Math.abs(a.pct) ? x : a),
    null,
  )
  diagnostics.oiSeries = {
    method: perMarket ? 'per-market' : 'factor',
    oiFactor: round(oiFactor, 4),
    firstLocalDay,
    localMarkets: localTickers.length,
    ...(oiFixMissing.length ? { missing: oiFixMissing } : {}),
    factorVsPerMarketLastDayPct: factorGap.length ? round(factorGap[factorGap.length - 1].pct, 2) : null,
    factorVsPerMarketWorst: worst ? { d: worst.d, pct: round(worst.pct, 1) } : null,
  }
  const volOn = new Map(dailyAdj.map((r) => [r.d, r.vol]))
  const daily: DayPoint[] = dailyAdj.map((r) => {
    const week = dayRange(addDays(r.d, -6), r.d).map((d) => volOn.get(d))
    return {
      d: r.d,
      vol: round(r.vol),
      oi: round(oiOf(r)),
      vol7dAvg: week.every((v) => v !== undefined) ? round(sum(week as number[]) / 7) : null,
    }
  })

  // First day each market had volume.
  const firstTradedOf = new Map<string, string>()
  for (const [ticker, rows] of dayCandles) {
    const first = rows.find((c) => c.v > 0 && c.t >= fromMs)
    if (first) firstTradedOf.set(ticker, new Date(first.t).toISOString().slice(0, 10))
  }
  const listings: ListingDay[] = dailyAdj.map((r) => ({
    d: r.d,
    markets: [...firstTradedOf.values()].filter((d) => d <= r.d).length,
  }))

  // Funding. Funding accrues only in the market's funding hours, so the rate is annualised over those.
  const nowMs = now
  const pausedNow = contracts.filter((c) => {
    const sch = schedules?.get(c.ticker)
    return refs.get(c.ticker)?.status === 'ACTIVE' && sch && !inWindows(sch, nowMs)
  })
  const lastRunning = new Map<string, number>()
  const hist = await poolSettled(pausedNow, CANDLE_CONCURRENCY, (c) =>
    fetchFundingHistory(c.ticker, c.fundingIntervalMin ?? 60, nowMs - 8 * DAY_MS, nowMs),
  )
  pausedNow.forEach((c, i) => {
    const sch = schedules?.get(c.ticker)
    const rows = hist[i]
    if (!sch || !rows) return
    // Latest rate for an interval that started while funding was running.
    for (let j = rows.length - 1; j >= 0; j -= 1) {
      if (inWindows(sch, rows[j].t)) {
        lastRunning.set(c.ticker, rows[j].rate)
        break
      }
    }
  })
  diagnostics.fundingPausedMarkets = pausedNow.length
  diagnostics.fundingPausedWithRate = lastRunning.size

  // Markets.
  const last30 = dayRange(addDays(today, -30), addDays(today, -1))
  const markets: Market[] = []
  const rawApr = new Map<string, number>()
  for (const c of contracts) {
    const ref = refs.get(c.ticker)
    const cls = classOf.get(c.ticker)
    const rate = fxOf(c.ticker)
    if (!ref || !cls || ref.status !== 'ACTIVE' || !rate || c.price === null) continue
    const byDay = new Map((dayCandles.get(c.ticker) ?? []).map((x) => [new Date(x.t).toISOString().slice(0, 10), x.v]))
    const hm = holidayMarketFor(ref.hours?.tz, cls)
    const sch = schedules?.get(c.ticker) ?? null
    const paused = sch !== null && !inWindows(sch, now)
    const perInterval = paused ? (lastRunning.get(c.ticker) ?? null) : c.fundingRate
    const hoursPerWeek = sch ? round(weeklyHours(sch), 2) : 168
    // Without the schedules the hours per week are unknown, and a 24/7 guess would overstate stock APR by 46%.
    const apr =
      schedules === null || perInterval === null || !c.fundingIntervalMin
        ? null
        : round(perInterval * (60 / c.fundingIntervalMin) * hoursPerWeek * (365 / 7) * 100, 2)
    const v30 = last30.map((d) => round((byDay.get(d) ?? 0) * rate))
    const prev7 = sum(v30.slice(16, 23))
    const last7 = sum(v30.slice(23))
    const aprRaw =
      schedules === null || perInterval === null || !c.fundingIntervalMin ? null : perInterval * (60 / c.fundingIntervalMin) * hoursPerWeek * (365 / 7) * 100
    if (aprRaw !== null) rawApr.set(c.ticker, aprRaw)
    markets.push({
      ticker: c.ticker,
      symbol: c.symbol,
      class: cls,
      quote: ref.quote,
      price: sig(c.price * rate),
      localPrice: sig(c.price),
      change24h: ref.change24hPct === null ? null : round(ref.change24hPct, 2),
      vol24h: round(c.vol24h * rate),
      oi: round(c.oi * rate),
      fundingApr: apr,
      fundingHoursPerWeek: hoursPerWeek,
      fundingPaused: paused,
      maxLeverage: ref.maxLeverage,
      sessionNow: hasReferenceMarket(ref.hours) ? sessionAt(ref.hours, now, holidays, hm) : null,
      oiShare: 0,
      vol7dChange: prev7 >= MIN_PREV_WEEK_VOL ? round(((last7 - prev7) / prev7) * 100, 1) : null,
      firstTraded: firstTradedOf.get(c.ticker) ?? null,
      vol30d: v30,
      longs: null,
      shorts: null,
      net7d: null,
    })
  }
  const totalOi = sum(markets.map((m) => m.oi))
  for (const m of markets) m.oiShare = totalOi > 0 ? round(m.oi / totalOi, 5) : 0
  markets.sort((a, b) => b.vol24h - a.vol24h)

  // Class totals.
  const classRows = CLASSES.map((cls) => {
    const ms = markets.filter((m) => m.class === cls)
    return {
      class: cls,
      vol24h: sum(ms.map((m) => m.vol24h)),
      oi: sum(ms.map((m) => m.oi)),
      markets: ms.length,
      vol30d: sum(lastDays(classDaily, 30).map((r) => r[cls])),
    }
  })
  const volPct = percentShares(classRows.map((c) => c.vol30d))
  const oiPct = percentShares(classRows.map((c) => c.oi))
  const classes: ClassTotal[] = classRows.map((c, i) => ({ ...c, volShare30dPct: volPct[i], oiSharePct: oiPct[i] }))

  const overview = buildOverview({
    now,
    today,
    launch,
    daily,
    classDaily,
    markets,
    listedOn: (d) => markets.filter((m) => m.firstTraded !== null && m.firstTraded <= d).length,
    excessRemoved,
    glitchDays: dailyAdj
      .filter((r) => r.vol > 1e6 && dayTotal(classRaw.get(r.d)!) / r.vol > 5)
      .map((r) => r.d),
  })

  const ctx: Ctx = { now, today, rates: fx.rates, refs, classOf, holidays, markets, fxOf, xyz }

  const [share, hours, weekend, execution, traders, calendar, tbill, flowsOut, premium] = await Promise.all([
    section('share', () => buildShare(ctx, overview, daily)),
    section('hours', async () => {
      if (!holidaysOk) throw new Error('no holiday calendar')
      return buildHours(ctx)
    }),
    section('weekend', async () => {
      if (!holidaysOk) throw new Error('no holiday calendar')
      return buildWeekend(ctx)
    }),
    section('execution', () => buildExecution(ctx)),
    section('traders', buildTraders),
    section('calendar', () => buildCalendar(ctx)),
    section('tbill', fetchTbill),
    section('flows', () => buildFlows(ctx, { launch, dayCandles, classDaily, daily })),
    section('premium', async () => {
      if (!holidaysOk) throw new Error('no holiday calendar')
      return buildPremium(ctx)
    }),
  ])
  for (const m of markets) {
    const f = flowsOut?.markets.get(m.ticker)
    if (f) Object.assign(m, f)
  }

  diagnostics.buildSeconds = round((Date.now() - started) / 1000, 1)
  lastDiagnostics = { ...diagnostics }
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
    funding: buildFunding(markets, rawApr, tbill),
    traders,
    calendar: calendar?.events ?? null,
    calendarMeta: calendar?.meta ?? null,
    listings,
    milestones: buildMilestones(launch, firstTradedOf, classOf, listings),
    flows: flowsOut?.flows ?? null,
    premium,
    staleSections: [],
  }
}

/** Market counts that get a marker on the time charts. */
const MARKET_MARKS = [50, 100, 150, 200, 250, 300]

/**
 * Dated markers for the time charts, taken from the data: the first market of each asset class, and
 * the days the number of markets that had traded reached a round number. The first week is left
 * out, since every class that opened with the exchange would crowd its first day.
 */
const buildMilestones = (
  launch: string,
  firstTradedOf: Map<string, string>,
  classOf: Map<string, AssetClass>,
  listings: ListingDay[],
): Milestone[] => {
  const settled = addDays(launch, 7)
  const firstOf = new Map<AssetClass, string>()
  for (const [ticker, d] of firstTradedOf) {
    const cls = classOf.get(ticker)
    if (cls && (!firstOf.has(cls) || d < firstOf.get(cls)!)) firstOf.set(cls, d)
  }
  const out: Milestone[] = [...firstOf.entries()]
    .filter(([, d]) => d >= settled)
    .map(([cls, d]) => ({ d, class: cls, markets: null }))
  for (const n of MARKET_MARKS) {
    const hit = listings.find((r) => r.markets >= n)
    if (hit && hit.d >= settled) out.push({ d: hit.d, class: null, markets: n })
  }
  return out.sort((a, b) => a.d.localeCompare(b.d))
}

type OverviewInput = {
  now: number
  today: string
  launch: string
  daily: DayPoint[]
  classDaily: ClassDay[]
  markets: Market[]
  listedOn: (d: string) => number
  excessRemoved: number
  glitchDays: string[]
}

const buildOverview = ({
  now,
  today,
  launch,
  daily,
  classDaily,
  markets,
  listedOn,
  excessRemoved,
  glitchDays,
}: OverviewInput): Overview => {
  const vols = daily.map((r) => r.vol)
  const window = (n: number, back: number) => sum(lastDays(daily, n, back).map((r) => r.vol))
  const oiOn = (d: string) => daily.find((r) => r.d === d)?.oi ?? null
  const last30 = lastDays(daily, 30).filter((r) => r.oi > 0)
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

  const f30 = fees(lastDays(classDaily, 30))
  const f30prev = fees(lastDays(classDaily, 30, 30))
  const f7 = fees(lastDays(classDaily, 7))
  const f7prev = fees(lastDays(classDaily, 7, 7))
  const mid = (f: { low: number; high: number }) => (f.low + f.high) / 2
  const latest = daily[daily.length - 1]
  const oi7 = oiOn(addDays(latest.d, -7))
  const oi30 = oiOn(addDays(latest.d, -30))
  const byOi = [...markets].sort((a, b) => b.oi - a.oi)
  const byVol = [...markets].sort((a, b) => b.vol24h - a.vol24h)
  const totalOi = sum(markets.map((m) => m.oi))
  const totalVol = sum(markets.map((m) => m.vol24h))
  const nActive = markets.length
  const listed7 = listedOn(addDays(today, -7))
  const listed30 = listedOn(addDays(today, -30))
  return {
    asOf: new Date(now).toISOString(),
    launch,
    activeMarkets: nActive,
    vol24h: totalVol,
    oi: totalOi,
    cumulativeVolume: sum(vols),
    vol7d: window(7, 0),
    vol7dPrev: window(7, 7),
    vol30d: window(30, 0),
    vol30dPrev: window(30, 30),
    oiSeriesLatest: latest.oi,
    oiSeriesLatestDay: latest.d,
    oi7dAgo: oi7,
    oi30dAgo: oi30,
    oiChange7dPct: pctChange(latest.oi, oi7),
    oiChange30dPct: pctChange(latest.oi, oi30),
    turnover30d: turnover === null ? null : round(turnover, 3),
    fees30d: f30,
    feesAllTime: fees(classDaily),
    growth: {
      volume: { wow: pctChange(window(7, 0), window(7, 7)), mom: pctChange(window(30, 0), window(30, 30)) },
      oi: { wow: pctChange(latest.oi, oi7), mom: pctChange(latest.oi, oi30) },
      activeMarkets: { wow: pctChange(nActive, listed7), mom: pctChange(nActive, listed30) },
      fees: { wow: pctChange(mid(f7), mid(f7prev)), mom: pctChange(mid(f30), mid(f30prev)) },
      feesLow: { wow: pctChange(f7.low, f7prev.low), mom: pctChange(f30.low, f30prev.low) },
    },
    concentration: {
      top10OiShare: totalOi > 0 ? round(sum(byOi.slice(0, 10).map((m) => m.oi)) / totalOi, 4) : 0,
      top10VolShare: totalVol > 0 ? round(sum(byVol.slice(0, 10).map((m) => m.vol24h)) / totalVol, 4) : 0,
      marketsUnder1mOi: markets.filter((m) => m.oi < 1e6).length,
      marketsTotal: nActive,
    },
    volumeNote: {
      candleDiscrepancy: glitchDays.length
        ? { from: glitchDays[0], to: glitchDays[glitchDays.length - 1], days: glitchDays.length }
        : null,
      localCurrencyExcessRemoved: round(excessRemoved),
    },
  }
}

const BUCKETS: { label: string; from: number; to: number }[] = [
  { label: 'Below -20%', from: -1e6, to: -20 },
  { label: '-20% to -5%', from: -20, to: -5 },
  { label: '-5% to 0%', from: -5, to: 0 },
  { label: 'Zero', from: 0, to: 0 },
  { label: 'Above 0% to 5%', from: 0, to: 5 },
  { label: '5% to 20%', from: 5, to: 20 },
  { label: '20% to 50%', from: 20, to: 50 },
  { label: 'Above 50%', from: 50, to: 1e6 },
]

const buildFunding = (markets: Market[], rawApr: Map<string, number>, tbill: number | null): Funding | null => {
  // Buckets use the unrounded rate, so "Zero" means exactly zero and not "rounds to zero".
  const withFunding = markets
    .filter((m) => rawApr.has(m.ticker))
    .map((m) => ({ ...m, fundingApr: rawApr.get(m.ticker) as number }))
  if (!withFunding.length) return null
  const oi = sum(withFunding.map((m) => m.oi))
  return {
    buckets: BUCKETS.map((b) => ({
      ...b,
      count: withFunding.filter((m) =>
        b.from === b.to ? m.fundingApr === 0 : b.from === 0 ? m.fundingApr > 0 && m.fundingApr < b.to : m.fundingApr >= b.from && m.fundingApr < b.to,
      ).length,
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
    startEquity: r.startEquity === null ? null : round(r.startEquity),
    endEquity: r.endEquity === null ? null : round(r.endEquity),
  }))
  return {
    duration: lb.duration,
    from: lb.start,
    to: lb.end,
    rows,
    totalPnl: sum(rows.map((r) => r.pnl)),
    totalEquity: rows.every((r) => r.endEquity !== null) ? sum(rows.map((r) => r.endEquity ?? 0)) : null,
    profitable: rows.filter((r) => r.pnl > 0).length,
    returnPctBasis: "The return QFEX's own leaderboard reports for the period. It is not profit divided by starting equity.",
    profitableOnly: true,
  }
}

/**
 * Market-moving economic releases only, by name: US jobs (NFP), US CPI and PCE, FOMC, and central-bank
 * rate decisions anywhere. Foreign CPI, GDP, retail sales and the like are left out as noise.
 */
const CENTRAL_BANK =
  /(Policy Rate|Repo Rate|Bank Rate|Deposit Facility|Overnight Rate|Target Rate|Interest Rate Decision|\b(ECB|BoE|BoJ|SNB|Riksbank|BoC|RBA|RBNZ|Copom)\b)/i
export const isKeyEvent = (e: { name: string; country: string | null }) => {
  const us = e.country === 'US' || /^US\b|^United States\b/.test(e.name)
  if (/\bFOMC\b/i.test(e.name)) return true
  if (us && /(Non[- ]?Farm|\bNFP\b|jobs report|\bCPI\b|\bPCE\b)/i.test(e.name)) return true
  return CENTRAL_BANK.test(e.name)
}

const buildCalendar = async (ctx: Ctx): Promise<{ events: CalendarEvent[]; meta: CalendarMeta }> => {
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

  const econ = cal.economic.filter(isKeyEvent)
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
  const events = [...earnings, ...economic].sort(
    (a, b) => a.date.localeCompare(b.date) || (a.at ?? '').localeCompare(b.at ?? '') || (b.vol24h ?? 0) - (a.vol24h ?? 0),
  )
  return { events, meta: { stale: cal.economicStale, fetchedAt: cal.economicFetchedAt, from, to } }
}

/**
 * A section a live build could not produce (a Hyperliquid 429, a slow endpoint, a venue that was down)
 * is filled from an earlier snapshot (`base`) and named in `staleSections`, with the time its numbers
 * were read in `staleAsOf`, so the page shows older numbers, says how old, rather than none; and a share
 * is never published with a venue counted as zero. Used at runtime with the committed file, and by the
 * deploy script with the file it is about to replace.
 */
export const fillFrom = (snap: Snapshot, base: Snapshot): Snapshot => {
  const committed = base
  const next: Snapshot = { ...snap }
  const stale: string[] = [...snap.staleSections]
  const dates: Record<string, string> = { ...snap.staleAsOf }
  // A section the base had itself filled keeps its own, older date; a part of one, its parent's.
  const mark = (name: string, parent?: string) => {
    if (!stale.includes(name)) stale.push(name)
    dates[name] = base.staleAsOf?.[name] ?? (parent ? base.staleAsOf?.[parent] : undefined) ?? base.asOf
  }
  const fill = (name: string, needed: boolean, apply: () => void, parent?: string) => {
    if (needed) {
      apply()
      mark(name, parent)
    }
  }
  fill('share', (!snap.share || snap.share.xyzMarkets == null || snap.share.headlineQfexShare == null) && !!committed.share, () => {
    next.share = committed.share
  })
  // Current share can be fine while trade.xyz's candle history failed: fill just the history.
  fill(
    'xyzVolume',
    !!next.share && !next.share.xyzVolume && !!committed.share?.xyzVolume,
    () => {
      next.share = { ...next.share!, xyzVolume: committed.share!.xyzVolume }
    },
    'share',
  )
  fill('hours', !snap.hours && !!committed.hours, () => {
    next.hours = committed.hours
  })
  if (next.hours && !next.hours.vsXyz && committed.hours?.vsXyz) {
    next.hours = { ...next.hours, vsXyz: committed.hours.vsXyz }
    mark('hours')
  }
  fill('weekend', !snap.weekend && !!committed.weekend, () => {
    next.weekend = committed.weekend
  })
  fill('execution', !snap.execution && !!committed.execution, () => {
    next.execution = committed.execution
  })
  fill('traders', !snap.traders && !!committed.traders, () => {
    next.traders = committed.traders
  })
  fill('calendar', !snap.calendar && !!committed.calendar, () => {
    next.calendar = committed.calendar
    next.calendarMeta = committed.calendarMeta
  })
  fill('funding', !snap.funding && !!committed.funding, () => {
    next.funding = committed.funding
    const old = new Map(committed.markets.map((m) => [m.ticker, m]))
    next.markets = snap.markets.map((m) => {
      const o = old.get(m.ticker)
      return o ? { ...m, fundingApr: o.fundingApr, fundingPaused: o.fundingPaused, fundingHoursPerWeek: o.fundingHoursPerWeek } : m
    })
  })
  fill('flows', !snap.flows && !!committed.flows, () => {
    next.flows = committed.flows
    const old = new Map(committed.markets.map((m) => [m.ticker, m]))
    next.markets = next.markets.map((m) => {
      const o = old.get(m.ticker)
      return o ? { ...m, longs: o.longs ?? null, shorts: o.shorts ?? null, net7d: o.net7d ?? null } : m
    })
  })
  fill('premium', !snap.premium && !!committed.premium, () => {
    next.premium = committed.premium
  })
  next.staleSections = stale
  next.staleAsOf = dates
  return next
}
