import { cachedSection, SIX_HOURS } from '../cache'
import { diagnostics, type Ctx, type DayCandles } from '../context'
import { poolSettled } from '../sources/http'
import { fetchLongShort, fetchOiHistory, fetchTakerVolume } from '../sources/qfex'
import { addDays, dayRange, utcDay } from '../sources/time'
import { round, sum } from '../stats'
import type { AssetClass, ClassDay, ClassValueDay, DayPoint, FlowDay, Flows } from '../types'

const CLASSES: AssetClass[] = ['us', 'world', 'index', 'commodity', 'fx']
/** Tickers at a time. Each fetches three endpoints at once. */
const CONCURRENCY = 8
/** A class's turnover is left out while its mean open interest is under this, in US dollars. */
const MIN_CLASS_OI = 1_000_000
const TOP = 10

type PerMarket = {
  oi: { t: number; oi: number }[]
  taker: { t: number; buy: number; sell: number }[]
  ls: { t: number; long: number; short: number }[]
}

export type MarketFlow = { longs: number | null; shorts: number | null; net7d: number | null }

const topShare = (values: number[]): number | null => {
  const total = sum(values)
  if (total <= 0) return null
  const top = [...values].sort((a, b) => b - a).slice(0, TOP)
  return round(sum(top) / total, 4)
}

/**
 * Positioning and order flow from QFEX's per-market history: open interest, taker buy and sell
 * volume, and the number of accounts long and short. Every market that ever listed is read, so
 * totals on past days include markets since delisted.
 */
export const buildFlows = async (
  ctx: Ctx,
  input: { launch: string; dayCandles: DayCandles; classDaily: ClassDay[]; daily: DayPoint[] },
): Promise<{ flows: Flows; markets: Map<string, MarketFlow> }> => {
  const { launch, dayCandles, classDaily, daily } = input
  // Every market that ever traded, listed or not. The rest have no history to read.
  const tickers = [...ctx.refs.keys()].filter((t) => (dayCandles.get(t) ?? []).some((c) => c.v > 0))
  const fromMs = Date.parse(`${launch}T00:00:00Z`)
  // Through the end of today, so the latest counts are current; history uses complete days only.
  const toMs = Date.parse(`${addDays(ctx.today, 1)}T00:00:00Z`)
  const lastDay = addDays(ctx.today, -1)

  const rows = await poolSettled(tickers, CONCURRENCY, async (t) => {
    const [oi, taker, ls] = await Promise.all([
      cachedSection(['qfex-oi-1d', t, launch, ctx.today], SIX_HOURS, () => fetchOiHistory(t, fromMs, toMs)),
      cachedSection(['qfex-taker-1d', t, launch, ctx.today], SIX_HOURS, () => fetchTakerVolume(t, fromMs, toMs)),
      cachedSection(['qfex-ls-1d', t, launch, ctx.today], SIX_HOURS, () => fetchLongShort(t, fromMs, toMs)),
    ])
    return { oi, taker, ls } satisfies PerMarket
  })
  const missing = tickers.filter((_, i) => rows[i] === null)
  diagnostics.flowsMissing = missing.length
  if (missing.length) diagnostics.flowsMissingTickers = missing
  // A missing market that matters would bend every total; a few with nothing in them would not.
  const missingOi = sum(ctx.markets.filter((m) => missing.includes(m.ticker)).map((m) => m.oi))
  const totalOi = sum(ctx.markets.map((m) => m.oi))
  if (missing.length > Math.max(3, Math.ceil(tickers.length * 0.03)) || (totalOi > 0 && missingOi / totalOi > 0.02)) {
    throw new Error(`per-market history failed for ${missing.length} markets`)
  }

  const days = dayRange(launch, lastDay)
  const flowOn = new Map<string, FlowDay>(days.map((d) => [d, { d, longs: 0, shorts: 0, buy: 0, sell: 0 }]))
  const buyBy = new Map<string, Record<AssetClass, { buy: number; sell: number }>>(
    days.map((d) => [d, Object.fromEntries(CLASSES.map((c) => [c, { buy: 0, sell: 0 }])) as Record<AssetClass, { buy: number; sell: number }>]),
  )
  const oiByClass = new Map<string, Record<AssetClass, number>>(days.map((d) => [d, { us: 0, world: 0, index: 0, commodity: 0, fx: 0 }]))
  const oiByMarket = new Map<string, number[]>(days.map((d) => [d, []]))
  const volByMarket = new Map<string, Map<string, number>>()
  const markets = new Map<string, MarketFlow>()
  const last7 = new Set(dayRange(addDays(lastDay, -6), lastDay))

  tickers.forEach((ticker, i) => {
    const r = rows[i]
    const cls = ctx.classOf.get(ticker)
    const fx = ctx.fxOf(ticker)
    if (!r || !cls || !fx) return

    // Close price per day, carried forward over days with no trade, to turn contracts into dollars.
    const closeOn = new Map((dayCandles.get(ticker) ?? []).map((c) => [utcDay(c.t), c.c]))
    let close: number | null = null
    const oiOn = new Map(r.oi.map((x) => [utcDay(x.t), x.oi]))
    for (const d of days) {
      close = closeOn.get(d) ?? close
      const contracts = oiOn.get(d)
      if (contracts === undefined || close === null || contracts <= 0) continue
      const usd = (contracts / 2) * close * fx
      oiByClass.get(d)![cls] += usd
      oiByMarket.get(d)!.push(usd)
    }

    const vol = new Map<string, number>()
    for (const c of dayCandles.get(ticker) ?? []) vol.set(utcDay(c.t), c.v * fx)
    volByMarket.set(ticker, vol)

    let net = 0
    let any = false
    for (const x of r.taker) {
      const d = utcDay(x.t)
      const buy = x.buy * fx
      const sell = x.sell * fx
      const f = flowOn.get(d)
      if (f) {
        f.buy += buy
        f.sell += sell
        const b = buyBy.get(d)![cls]
        b.buy += buy
        b.sell += sell
      }
      if (last7.has(d)) {
        net += buy - sell
        any = true
      }
    }

    for (const x of r.ls) {
      const f = flowOn.get(utcDay(x.t))
      if (!f) continue
      f.longs += x.long
      f.shorts += x.short
    }
    const latest = r.ls.at(-1)
    markets.set(ticker, {
      longs: latest ? latest.long : null,
      shorts: latest ? latest.short : null,
      net7d: any ? round(net) : null,
    })
  })

  // Trim the days before any of the new series has data.
  const first = days.find((d) => {
    const f = flowOn.get(d)!
    return f.buy + f.sell > 0 || f.longs + f.shorts > 0
  })
  if (!first) throw new Error('per-market history is empty')
  const span = days.filter((d) => d >= first)

  const flowDays = span.map((d) => {
    const f = flowOn.get(d)!
    return { d, longs: f.longs, shorts: f.shorts, buy: round(f.buy), sell: round(f.sell) }
  })

  const week = (d: string) => dayRange(addDays(d, -6), d)
  const full = (d: string) => addDays(d, -6) >= first

  const buyShare7d: ClassValueDay[] = span.filter(full).map((d) => {
    const row: ClassValueDay = { d }
    let buy = 0
    let total = 0
    for (const c of CLASSES) {
      const b = sum(week(d).map((w) => buyBy.get(w)![c].buy))
      const s = sum(week(d).map((w) => buyBy.get(w)![c].sell))
      buy += b
      total += b + s
      row[c] = b + s > 0 ? round(b / (b + s), 4) : null
    }
    row.all = total > 0 ? round(buy / total, 4) : null
    return row
  })

  const concentration = span.map((d) => {
    const weekVol = [...volByMarket.values()].map((v) => sum(week(d).map((w) => v.get(w) ?? 0)))
    return { d, vol7d: full(d) ? topShare(weekVol) : null, oi: topShare(oiByMarket.get(d)!) }
  })

  const volOn = new Map(classDaily.map((r) => [r.d, r]))
  const turnover7d: ClassValueDay[] = span.filter(full).map((d) => {
    const row: ClassValueDay = { d }
    for (const c of CLASSES) {
      const vol = sum(week(d).map((w) => volOn.get(w)?.[c] ?? 0)) / 7
      const oi = sum(week(d).map((w) => oiByClass.get(w)![c])) / 7
      row[c] = oi >= MIN_CLASS_OI ? round(vol / oi, 3) : null
    }
    return row
  })

  // Cross-check: the per-market history, summed, against the exchange's own series on the same day.
  const seriesOi = daily.find((r) => r.d === lastDay)?.oi ?? null
  const mineOi = sum(Object.values(oiByClass.get(lastDay) ?? {}))
  const oiCheckPct = seriesOi ? round(((mineOi - seriesOi) / seriesOi) * 100, 1) : null
  const takerLast30 = sum(flowDays.slice(-30).map((f) => f.buy + f.sell))
  const seriesLast30 = sum(daily.slice(-30).map((r) => r.vol))
  diagnostics.flows = {
    tickers: tickers.length,
    first,
    oiCheckPct,
    takerVsSeriesLast30Pct: seriesLast30 ? round(((takerLast30 - seriesLast30) / seriesLast30) * 100, 1) : null,
  }

  return {
    flows: { from: first, to: lastDay, days: flowDays, buyShare7d, concentration, turnover7d, oiCheckPct },
    markets,
  }
}
