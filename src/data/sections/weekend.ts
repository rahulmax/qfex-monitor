import { median, pearson, round, sum } from '../stats'
import { addDays, localParts, startOfUtcDay, utcDay } from '../sources/time'
import { fetchCandles, type Candle } from '../sources/qfex'
import { poolSettled } from '../sources/http'
import { cachedSection, SIX_HOURS } from '../cache'
import { hasReferenceMarket } from '../sessions'
import { diagnostics, type Ctx } from '../context'
import type { Weekend, WeekendPoint } from '../types'

const NY = 'America/New_York'
const WEEKENDS = 12
const TOP_MARKETS = 25
const US_INDICES = new Set(['US100-USD', 'US500-USD'])

const isFriday = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay() === 5

export const buildWeekend = async (ctx: Ctx): Promise<Weekend> => {
  const candidates = ctx.markets.filter((m) => m.class === 'us' || US_INDICES.has(m.ticker))
  // Pre-IPO names trade around the clock and have no Friday close to measure from.
  const excluded = candidates.filter((m) => !hasReferenceMarket(ctx.refs.get(m.ticker)?.hours ?? null)).map((m) => m.symbol)
  const universe = candidates
    .filter((m) => hasReferenceMarket(ctx.refs.get(m.ticker)?.hours ?? null))
    .sort((a, b) => sum(b.vol30d) - sum(a.vol30d))
    .slice(0, TOP_MARKETS)

  // The last 12 Fridays whose Monday is already in the past.
  const today = ctx.today
  const fridays: string[] = []
  for (let d = addDays(today, -4); fridays.length < WEEKENDS; d = addDays(d, -1)) {
    if (isFriday(d)) fridays.push(d)
  }
  const oldest = fridays[fridays.length - 1]
  const from = Date.parse(`${addDays(oldest, -2)}T00:00:00Z`)
  const to = startOfUtcDay(ctx.now)

  const usHolidays = ctx.holidays.get('us_equities') ?? new Set<string>()
  const candles = await poolSettled(universe, 8, (m) =>
    cachedSection(['qfex-1h-weekend', m.ticker, utcDay(to)], SIX_HOURS, () => fetchCandles(m.ticker, '1HOUR', from, to)),
  )

  const missing = candles.filter((r) => r === null).length
  diagnostics.weekendCandleMissing = missing
  if (missing > Math.ceil(universe.length * 0.1)) throw new Error(`hourly candles failed for ${missing} of ${universe.length} markets`)

  const points: WeekendPoint[] = []
  universe.forEach((m, i) => {
    const rows = candles[i]
    if (!rows) return
    const byKey = new Map<string, Candle>()
    for (const c of rows) {
      const p = localParts(c.t, NY)
      byKey.set(`${p.date}T${p.hour}`, c)
    }
    for (const fri of fridays) {
      const mon = addDays(fri, 3)
      if (usHolidays.has(fri) || usHolidays.has(mon)) continue
      const friClose = byKey.get(`${fri}T15`)?.c
      const sunClose = byKey.get(`${addDays(fri, 2)}T17`)?.c
      const monOpen = byKey.get(`${mon}T10`)?.o
      if (!friClose || !sunClose || !monOpen) continue
      points.push({
        symbol: m.symbol,
        week: fri,
        weekendMove: round((sunClose / friClose - 1) * 100, 2),
        mondayMove: round((monOpen / friClose - 1) * 100, 2),
      })
    }
  })
  if (!points.length) throw new Error('no weekend points')

  const stats = (ps: WeekendPoint[]) => {
    const meaningful = ps.filter((p) => Math.abs(p.weekendMove) >= 0.1 && Math.abs(p.mondayMove) >= 0.1)
    const same = meaningful.filter((p) => Math.sign(p.weekendMove) === Math.sign(p.mondayMove)).length
    const corr = pearson(
      ps.map((p) => p.weekendMove),
      ps.map((p) => p.mondayMove),
    )
    const resid = pearson(
      ps.map((p) => p.weekendMove),
      ps.map((p) => p.mondayMove - p.weekendMove),
    )
    const mx = sum(ps.map((p) => p.weekendMove)) / ps.length
    const my = sum(ps.map((p) => p.mondayMove)) / ps.length
    const sxx = sum(ps.map((p) => (p.weekendMove - mx) ** 2))
    const slope = sxx > 0 ? sum(ps.map((p) => (p.weekendMove - mx) * (p.mondayMove - my))) / sxx : null
    return { hit: meaningful.length ? same / meaningful.length : null, corr, resid, slope }
  }
  const all = stats(points)
  const med = median(points.map((p) => Math.abs(p.weekendMove - p.mondayMove)))

  const weeks = [...new Set(points.map((p) => p.week))].sort()
  const perWeekend = weeks.map((week) => {
    const ps = points.filter((p) => p.week === week)
    return {
      week,
      n: ps.length,
      hitRate: (() => {
        const h = stats(ps).hit
        return h === null ? null : round(h, 4)
      })(),
      meanWeekend: round(sum(ps.map((p) => p.weekendMove)) / ps.length, 3),
      meanMonday: round(sum(ps.map((p) => p.mondayMove)) / ps.length, 3),
    }
  })

  // Least squares: Monday = intercept + slope x weekend.
  const xs = points.map((p) => p.weekendMove)
  const ys = points.map((p) => p.mondayMove)
  const mx = sum(xs) / xs.length
  const my = sum(ys) / ys.length
  const sxx = sum(xs.map((x) => (x - mx) ** 2))
  const slope = sxx > 0 ? sum(xs.map((x, i) => (x - mx) * (ys[i] - my))) / sxx : null

  // Leave one weekend out, in turn: how much do the headline numbers depend on any single weekend?
  const loo = weeks.map((w) => stats(points.filter((p) => p.week !== w)))
  const range = (vals: (number | null)[]) => {
    const v = vals.filter((x): x is number => x !== null)
    return v.length ? { min: round(Math.min(...v), 4), max: round(Math.max(...v), 4) } : null
  }

  return {
    points: points.sort((a, b) => a.week.localeCompare(b.week) || a.symbol.localeCompare(b.symbol)),
    n: points.length,
    weekends: weeks.length,
    markets: new Set(points.map((p) => p.symbol)).size,
    excluded,
    sundayTime: 'Sunday 18:00 New York time (the close of the 17:00 hourly candle); Friday close is 16:00; Monday is 10:00',
    perWeekend,
    slope: slope === null ? null : round(slope, 3),
    intercept: slope === null ? null : round(my - slope * mx, 3),
    leaveOneOut: {
      hitRate: range(loo.map((x) => x.hit)),
      correlation: range(loo.map((x) => x.corr)),
      slope: range(loo.map((x) => x.slope)),
      residualCorrelation: range(loo.map((x) => x.resid)),
    },
    residualCorrelation: all.resid === null ? null : round(all.resid, 3),
    directionHitRate: all.hit === null ? null : round(all.hit, 4),
    correlation: all.corr === null ? null : round(all.corr, 4),
    medianError: med === null ? null : round(med, 3),
  }
}
