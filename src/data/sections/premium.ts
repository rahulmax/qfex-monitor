import { cachedSection, SIX_HOURS } from '../cache'
import { diagnostics, type Ctx } from '../context'
import { hasReferenceMarket, holidayMarketFor, sessionAt } from '../sessions'
import { poolSettled } from '../sources/http'
import { fetchCandles, fetchIndexHourly } from '../sources/qfex'
import { DAY_MS, HOUR_MS, addDays, startOfUtcDay, utcDay } from '../sources/time'
import { median, round, sum } from '../stats'
import type { Premium, Session } from '../types'

const SESSIONS: Session[] = ['open', 'extended', 'overnight', 'weekend', 'holiday']
/** Same window and markets as the hours section, so the hourly candles come from the same cache entries. */
const WINDOW_DAYS = 28
const TOP_MARKETS = 40
/** A session with fewer market-hours than this is left out: its median would be a handful of trades. */
const MIN_HOURS = 50
/** A gap past this, in basis points, is a bad index print (some markets show 40-90% gaps for hours at a time), not a price. */
const BAD_PRINT_BPS = 1000

const quantile = (sorted: number[], q: number) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))]

/**
 * How far QFEX's last trade of each hour sits from QFEX's own index price at the same moment, grouped
 * by the session the reference market was in. Hours with no trade are skipped. The index keeps moving
 * while the reference market is shut, so this measures the gap funding charges for, not the drift
 * from the reference market's last price.
 */
export const buildPremium = async (ctx: Ctx): Promise<Premium> => {
  const end = startOfUtcDay(ctx.now)
  const start = end - WINDOW_DAYS * DAY_MS
  const top = [...ctx.markets]
    .sort((a, b) => sum(b.vol30d) - sum(a.vol30d))
    .slice(0, TOP_MARKETS)
    .filter((m) => hasReferenceMarket(ctx.refs.get(m.ticker)?.hours ?? null))

  const rows = await poolSettled(top, 6, async (m) => {
    const [candles, index] = await Promise.all([
      cachedSection(['qfex-1h', m.ticker, utcDay(end)], SIX_HOURS, () => fetchCandles(m.ticker, '1HOUR', start, end)),
      cachedSection(['qfex-index-1h', m.ticker, utcDay(end)], SIX_HOURS, () => fetchIndexHourly(m.ticker, start, end)),
    ])
    return { candles, index }
  })
  const missing = rows.filter((r) => r === null).length
  diagnostics.premiumMissing = missing
  if (missing > Math.ceil(top.length * 0.1)) throw new Error(`index history failed for ${missing} of ${top.length} markets`)

  const gaps = new Map<Session, number[]>(SESSIONS.map((s) => [s, []]))
  let measured = 0
  let dropped = 0
  top.forEach((m, i) => {
    const r = rows[i]
    const ref = ctx.refs.get(m.ticker)
    if (!r || !ref?.hours || !r.index.length) return
    measured += 1
    const hm = holidayMarketFor(ref.hours.tz, m.class)
    const indexAt = new Map(r.index.map((x) => [x.t, x.c]))
    for (const c of r.candles) {
      if (c.t < start || c.t >= end || c.v <= 0) continue
      const idx = indexAt.get(c.t)
      if (!idx) continue
      // The session at the middle of the hour stands for the hour.
      const session = sessionAt(ref.hours, c.t + HOUR_MS / 2, ctx.holidays, hm) ?? 'open'
      const gap = (c.c / idx - 1) * 1e4
      if (Math.abs(gap) > BAD_PRINT_BPS) {
        dropped += 1
        continue
      }
      gaps.get(session)!.push(gap)
    }
  })
  if (!measured) throw new Error('no index history')

  return {
    from: utcDay(start),
    to: addDays(utcDay(end), -1),
    markets: measured,
    dropped,
    sessions: SESSIONS.flatMap((session) => {
      const xs = gaps.get(session)!
      if (xs.length < MIN_HOURS) return []
      const abs = xs.map(Math.abs).sort((a, b) => a - b)
      return [
        {
          session,
          hours: xs.length,
          medianAbsBps: round(median(abs) ?? 0, 2),
          p90AbsBps: round(quantile(abs, 0.9), 2),
          meanBps: round(sum(xs) / xs.length, 2),
        },
      ]
    }),
  }
}
