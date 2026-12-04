import { cachedSection, SIX_HOURS } from '../cache'
import { hasReferenceMarket, holidayMarketFor, sessionAt } from '../sessions'
import { fetchHlCandles } from '../sources/hyperliquid'
import { matchXyz } from './share'
import { round, sum } from '../stats'
import { DAY_MS, addDays, localParts, startOfUtcDay, utcDay } from '../sources/time'
import { fetchCandles } from '../sources/qfex'
import { poolSettled } from '../sources/http'
import { diagnostics, type Ctx } from '../context'
import type { AssetClass, Hours, HourCell, HoursVsXyz, Session } from '../types'

const SESSIONS: Session[] = ['open', 'extended', 'overnight', 'weekend', 'holiday']
const NY = 'America/New_York'
const WINDOW_DAYS = 28
const TOP_MARKETS = 40
const SLICE_MS = 5 * 60_000

/**
 * Share of one hour (starting at `t`) spent in each session, sampled every 5 minutes, so an hour
 * that straddles an open or close is split rather than given wholly to the session it starts in.
 */
const hourSplit = (t: number, at: (ms: number) => Session): Map<Session, number> => {
  const out = new Map<Session, number>()
  const n = 3_600_000 / SLICE_MS
  for (let k = 0; k < n; k += 1) {
    const s = at(t + k * SLICE_MS)
    out.set(s, (out.get(s) ?? 0) + 1 / n)
  }
  return out
}

export const buildHours = async (ctx: Ctx): Promise<Hours> => {
  const end = startOfUtcDay(ctx.now)
  const start = end - WINDOW_DAYS * DAY_MS
  const top = [...ctx.markets].sort((a, b) => sum(b.vol30d) - sum(a.vol30d)).slice(0, TOP_MARKETS)

  // Tickers both venues list, among the markets measured here.
  const xyzAssets = ctx.xyz
  const same = xyzAssets
    ? matchXyz(ctx, xyzAssets).matched.filter((x) => top.some((m) => m.ticker === x.ticker) && hasReferenceMarket(ctx.refs.get(x.ticker)?.hours ?? null))
    : []
  const day = utcDay(end)
  const xyzCandles = await poolSettled(same, 3, (x) =>
    cachedSection(['xyz-1h', x.xyz.coin, day], SIX_HOURS, () => fetchHlCandles(x.xyz.coin, '1h', start, end)),
  )

  const candles = await poolSettled(top, 8, (m) =>
    cachedSection(['qfex-1h', m.ticker, utcDay(end)], SIX_HOURS, () => fetchCandles(m.ticker, '1HOUR', start, end)),
  )

  const missing = candles.filter((r) => r === null).length
  diagnostics.hoursCandleMissing = missing
  if (missing > Math.ceil(top.length * 0.1)) throw new Error(`hourly candles failed for ${missing} of ${top.length} markets`)

  const bySession = new Map<Session, number>(SESSIONS.map((s) => [s, 0]))
  const classTotal = new Map<AssetClass, { all: number; closed: number }>()
  const daily = new Map<string, { open: number; closed: number }>()
  const cellSum = new Map<string, number>()
  let measured = 0

  const excluded: string[] = []
  const qfexSame = new Map<string, { open: number; closed: number }>()
  const sameSet = new Set(same.map((x) => x.ticker))
  const sessionFn = new Map<string, (ms: number) => Session>()
  top.forEach((m, i) => {
    const rows = candles[i]
    const ref = ctx.refs.get(m.ticker)
    if (!ref?.hours || !hasReferenceMarket(ref.hours)) {
      excluded.push(m.symbol)
      return
    }
    if (!rows) return
    measured += 1
    const fx = ctx.fxOf(m.ticker)
    const hm = holidayMarketFor(ref.hours.tz, m.class)
    const at = (ms: number): Session => sessionAt(ref.hours, ms, ctx.holidays, hm) ?? 'open'
    sessionFn.set(m.ticker, at)
    for (const c of rows) {
      if (c.t < start || c.t >= end) continue
      const vol = c.v * fx
      if (vol <= 0) continue
      const d = utcDay(c.t)
      const dd = daily.get(d) ?? { open: 0, closed: 0 }
      const ct = classTotal.get(m.class) ?? { all: 0, closed: 0 }
      for (const [session, frac] of hourSplit(c.t, at)) {
        const v = vol * frac
        bySession.set(session, (bySession.get(session) ?? 0) + v)
        ct.all += v
        if (session === 'open') dd.open += v
        else {
          ct.closed += v
          dd.closed += v
        }
        if (sameSet.has(m.ticker)) {
          const q = qfexSame.get(d) ?? { open: 0, closed: 0 }
          if (session === 'open') q.open += v
          else q.closed += v
          qfexSame.set(d, q)
        }
      }
      classTotal.set(m.class, ct)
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

  let vsXyz: HoursVsXyz | null = null
  const xyzSame = new Map<string, { open: number; closed: number }>()
  const measuredSame: string[] = []
  same.forEach((x, i) => {
    const rows = xyzCandles[i]
    const at = sessionFn.get(x.ticker)
    if (!rows || !at) return
    measuredSame.push(x.symbol)
    for (const c of rows) {
      if (c.t < start || c.t >= end || c.usd <= 0) continue
      const d = utcDay(c.t)
      const dd = xyzSame.get(d) ?? { open: 0, closed: 0 }
      for (const [session, frac] of hourSplit(c.t, at)) {
        if (session === 'open') dd.open += c.usd * frac
        else dd.closed += c.usd * frac
      }
      xyzSame.set(d, dd)
    }
  })
  // One failed ticker would skew the comparison, so any failure means no comparison.
  if (xyzSame.size && !xyzCandles.some((r) => r === null)) {
    const closedShare = (m: Map<string, { open: number; closed: number }>) => {
      const o = sum([...m.values()].map((v) => v.open))
      const c = sum([...m.values()].map((v) => v.closed))
      return o + c > 0 ? round(c / (o + c), 4) : 0
    }
    const rows = (m: Map<string, { open: number; closed: number }>) =>
      [...m.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([d, v]) => ({ d, open: round(v.open), closed: round(v.closed) }))
    vsXyz = {
      tickers: measuredSame,
      qfexClosedShare: closedShare(qfexSame),
      xyzClosedShare: closedShare(xyzSame),
      xyzDaily: rows(xyzSame),
      qfexDaily: rows(qfexSame),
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
    excludedMarkets: excluded,
    method:
      'Each hourly candle is split into 5-minute slices and each slice is counted in the session the reference market was in at that moment. Markets that are open around the clock with no reference market (pre-IPO names) are left out. Early closes on shortened days are not in the exchange calendar, so they are not handled.',
    vsXyz,
  }
}
