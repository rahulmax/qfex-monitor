import { holidayMarketFor, sessionAt } from '../sessions'
import { round, sum } from '../stats'
import { DAY_MS, addDays, localParts, startOfUtcDay, utcDay } from '../sources/time'
import { fetchCandles } from '../sources/qfex'
import { poolSettled } from '../sources/http'
import type { Ctx } from '../context'
import type { AssetClass, Hours, HourCell, Session } from '../types'

const SESSIONS: Session[] = ['open', 'extended', 'overnight', 'weekend', 'holiday']
const NY = 'America/New_York'
const WINDOW_DAYS = 28
const TOP_MARKETS = 40

export const buildHours = async (ctx: Ctx): Promise<Hours> => {
  const end = startOfUtcDay(ctx.now)
  const start = end - WINDOW_DAYS * DAY_MS
  const top = [...ctx.markets].sort((a, b) => sum(b.vol30d) - sum(a.vol30d)).slice(0, TOP_MARKETS)

  const candles = await poolSettled(top, 8, (m) => fetchCandles(m.ticker, '1HOUR', start, end))

  const bySession = new Map<Session, number>(SESSIONS.map((s) => [s, 0]))
  const classTotal = new Map<AssetClass, { all: number; closed: number }>()
  const daily = new Map<string, { open: number; closed: number }>()
  const cellSum = new Map<string, number>()
  let measured = 0

  top.forEach((m, i) => {
    const rows = candles[i]
    const ref = ctx.refs.get(m.ticker)
    if (!rows || !ref?.hours) return
    measured += 1
    const fx = ctx.fxOf(m.ticker)
    const hm = holidayMarketFor(ref.hours.tz, m.class)
    for (const c of rows) {
      if (c.t < start || c.t >= end) continue
      const vol = c.v * fx
      if (vol <= 0) continue
      const session = sessionAt(ref.hours, c.t, ctx.holidays, hm) ?? 'open'
      bySession.set(session, (bySession.get(session) ?? 0) + vol)
      const ct = classTotal.get(m.class) ?? { all: 0, closed: 0 }
      ct.all += vol
      if (session !== 'open') ct.closed += vol
      classTotal.set(m.class, ct)
      const d = utcDay(c.t)
      const dd = daily.get(d) ?? { open: 0, closed: 0 }
      if (session === 'open') dd.open += vol
      else dd.closed += vol
      daily.set(d, dd)
      const p = localParts(c.t, NY)
      const key = `${p.dow}-${p.hour}`
      cellSum.set(key, (cellSum.get(key) ?? 0) + vol)
    }
  })
  if (!measured) throw new Error('no hourly candles')

  // How many times each New York hour-of-week occurs in the window (DST shifts the counts).
  const occurrences = new Map<string, number>()
  for (let t = start; t < end; t += 3_600_000) {
    const p = localParts(t, NY)
    const key = `${p.dow}-${p.hour}`
    occurrences.set(key, (occurrences.get(key) ?? 0) + 1)
  }
  const heatmap: HourCell[] = []
  for (let dow = 0; dow < 7; dow += 1) {
    for (let hour = 0; hour < 24; hour += 1) {
      const key = `${dow}-${hour}`
      const n = occurrences.get(key) ?? 0
      heatmap.push({ dow, hour, vol: n ? round((cellSum.get(key) ?? 0) / n) : 0 })
    }
  }

  const total = sum([...bySession.values()])
  return {
    from: utcDay(start),
    to: addDays(utcDay(end), -1),
    markets: measured,
    bySession: SESSIONS.map((session) => {
      const vol = bySession.get(session) ?? 0
      return { session, vol: round(vol), share: total ? round(vol / total, 4) : 0 }
    }),
    closedShareByClass: [...classTotal.entries()].map(([cls, t]) => ({
      class: cls,
      share: t.all ? round(t.closed / t.all, 4) : 0,
      // Volume traded while the reference market was closed.
      vol: round(t.closed),
    })),
    heatmap,
    daily: [...daily.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([d, v]) => ({ d, open: round(v.open), closed: round(v.closed) })),
  }
}
