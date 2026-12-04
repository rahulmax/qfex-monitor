import type { AssetClass, Session } from './types'
import type { Holidays, MarketHours } from './sources/qfex'
import { clockToSecs, DAY_NAMES, localParts } from './sources/time'

const SESSION_MAP: Record<string, Session> = {
  open: 'open',
  pre_market: 'extended',
  post_market: 'extended',
  weekend: 'weekend',
}

/** Which reference-market holiday calendar applies to a market, or null if none is known. */
export const holidayMarketFor = (tz: string | undefined, cls: AssetClass): string | null => {
  if (!tz || cls === 'fx') return null
  if (cls === 'commodity' || tz === 'America/Chicago') return 'us_futures'
  switch (tz) {
    case 'America/New_York':
      return 'us_equities'
    case 'Asia/Seoul':
      return 'kr_equities'
    case 'Asia/Tokyo':
      return 'jp_equities'
    case 'Asia/Shanghai':
      return 'cn_equities'
    case 'Europe/Stockholm':
      return 'se_equities'
    default:
      return null
  }
}

/** A closing time like 15:59:59 means "until the end of that minute". */
const closeSecs = (close: string) => {
  const s = clockToSecs(close)
  return close.endsWith(':59') ? s + 1 : s
}

/**
 * Session of the reference market at the instant `ms`, using the market's own
 * time zone (DST-aware). A weekday time no session covers is 'overnight'.
 */
export const sessionAt = (
  hours: MarketHours | null,
  ms: number,
  holidays: Holidays | null,
  holidayMarket: string | null,
): Session | null => {
  if (!hours) return null
  const p = localParts(ms, hours.tz)
  const weekday = p.dow < 5
  if (weekday && holidayMarket && holidays?.get(holidayMarket)?.has(p.date)) return 'holiday'
  const windows = hours[DAY_NAMES[p.dow]]
  if (Array.isArray(windows)) {
    for (const w of windows) {
      if (p.secs >= clockToSecs(w.open) && p.secs < closeSecs(w.close)) {
        return SESSION_MAP[w.session] ?? 'extended'
      }
    }
  }
  return weekday ? 'overnight' : 'weekend'
}
