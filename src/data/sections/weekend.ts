import { median, pearson, round, sum } from '../stats'
import { addDays, localParts, startOfUtcDay } from '../sources/time'
import { fetchCandles, type Candle } from '../sources/qfex'
import { poolSettled } from '../sources/http'
import type { Ctx } from '../context'
import type { Weekend, WeekendPoint } from '../types'

const NY = 'America/New_York'
const WEEKENDS = 12
const TOP_MARKETS = 25
const US_INDICES = new Set(['US100-USD', 'US500-USD'])

const isFriday = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay() === 5

export const buildWeekend = async (ctx: Ctx): Promise<Weekend> => {
  const universe = ctx.markets
    .filter((m) => m.class === 'us' || US_INDICES.has(m.ticker))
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
  const candles = await poolSettled(universe, 8, (m) => fetchCandles(m.ticker, '1HOUR', from, to))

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

  const meaningful = points.filter((p) => Math.abs(p.weekendMove) >= 0.1 && Math.abs(p.mondayMove) >= 0.1)
  const same = meaningful.filter((p) => Math.sign(p.weekendMove) === Math.sign(p.mondayMove)).length
  const corr = pearson(
    points.map((p) => p.weekendMove),
    points.map((p) => p.mondayMove),
  )
  const med = median(points.map((p) => Math.abs(p.weekendMove - p.mondayMove)))
  return {
    points: points.sort((a, b) => a.week.localeCompare(b.week) || a.symbol.localeCompare(b.symbol)),
    n: points.length,
    directionHitRate: meaningful.length ? round(same / meaningful.length, 4) : null,
    correlation: corr === null ? null : round(corr, 4),
    medianError: med === null ? null : round(med, 3),
  }
}

