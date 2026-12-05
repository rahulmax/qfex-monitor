import type { Market } from '@/data/types'
import type { LiveStats } from './feed'

/** A market with the live feed laid over the hourly snapshot. */
export type LiveMarket = Market & {
  /** Best ask minus best bid over the midpoint, in basis points. Null until the feed has both sides. */
  spreadBps: number | null
  /** True once the feed has a mark price for this market. */
  live: boolean
}

/** US dollars per unit of the market's quote currency, from the snapshot. 1 for USD markets. */
export const fxOf = (m: Market) => (m.quote === 'USD' || !(m.localPrice > 0) ? 1 : m.price / m.localPrice)

export function spreadBps(bid: number | null, ask: number | null): number | null {
  if (bid == null || ask == null || !(bid > 0) || !(ask >= bid)) return null
  return ((ask - bid) / ((ask + bid) / 2)) * 1e4
}

/**
 * Lays the latest feed values over the snapshot: price is the mark price, volume and open
 * interest are QFEX's own live counts. Open interest in the feed counts both sides, so it is
 * halved to match the one-sided figure used everywhere else. Non-USD markets convert at the
 * snapshot's exchange rate. OI share is worked out again from the live totals. Anything the feed
 * does not carry keeps its hourly value.
 */
export function withLive(markets: Market[], stats: Map<string, LiveStats>): LiveMarket[] {
  const rows = markets.map((m): LiveMarket => {
    const s = stats.get(m.ticker)
    if (!s) return { ...m, spreadBps: null, live: false }
    const fx = fxOf(m)
    const mark = s.mark ?? m.localPrice
    return {
      ...m,
      price: s.mark != null ? s.mark * fx : m.price,
      localPrice: mark,
      vol24h: s.vol24h != null ? s.vol24h * fx : m.vol24h,
      oi: s.oiContracts != null ? (s.oiContracts / 2) * mark * fx : m.oi,
      spreadBps: spreadBps(s.bid, s.ask),
      live: s.mark != null,
    }
  })
  if (!stats.size) return rows
  const total = rows.reduce((sum, m) => sum + (m.oi ?? 0), 0)
  return total > 0 ? rows.map((m) => ({ ...m, oiShare: (m.oi ?? 0) / total })) : rows
}
