import { round } from '../stats'
import { fetchOiHistory, OI_SLUGS, type OiSlugKey } from '../sources/defillama'
import { fetchXyz, type XyzAsset } from '../sources/hyperliquid'
import { fetchVariationalRwa } from '../sources/variational'
import { diagnostics, type Ctx } from '../context'
import type { DayPoint, Overlap, Overview, Share, ShareDay, Venue } from '../types'

// QFEX symbols that trade.xyz lists under another name. Every pair is price-checked below.
const XYZ_ALIASES: Record<string, string> = {
  US100: 'XYZ100',
  US500: 'SP500',
  BRENT: 'BRENTOIL',
  NIKKEI: 'JP225',
  SKHYNIX: 'SKHX',
  SAMSUNG: 'SMSN',
}

const PRICE_TOLERANCE = 0.1
const OVERLAP_COUNT = 15

export type Matched = { symbol: string; ticker: string; xyz: XyzAsset }

/** Active QFEX markets that have a verified twin on trade.xyz. */
export const matchXyz = (ctx: Ctx, xyz: XyzAsset[]): { matched: Matched[]; rejected: string[]; unmatched: string[] } => {
  const bySymbol = new Map(xyz.map((a) => [a.symbol, a]))
  const matched: Matched[] = []
  const rejected: string[] = []
  const unmatched: string[] = []
  for (const m of ctx.markets) {
    const twin = bySymbol.get(XYZ_ALIASES[m.symbol] ?? m.symbol)
    if (!twin) {
      unmatched.push(m.symbol)
      continue
    }
    const ratio = m.price / twin.markPx
    if (!Number.isFinite(ratio) || Math.abs(ratio - 1) > PRICE_TOLERANCE) {
      rejected.push(`${m.symbol}~${twin.symbol} (price ratio ${ratio.toFixed(3)})`)
      continue
    }
    matched.push({ symbol: m.symbol, ticker: m.ticker, xyz: twin })
  }
  return { matched, rejected, unmatched }
}

const settle = async <T>(label: string, p: Promise<T>): Promise<T | null> => {
  try {
    return await p
  } catch (err) {
    console.warn(`[share] ${label} failed:`, (err as Error).message)
    return null
  }
}

export const buildShare = async (ctx: Ctx, overview: Overview, daily: DayPoint[]): Promise<Share> => {
  const keys = (Object.keys(OI_SLUGS) as OiSlugKey[]).filter((k) => k !== 'qfex')
  const [xyz, variational, ...histories] = await Promise.all([
    settle('xyz', fetchXyz()),
    settle('variational', fetchVariationalRwa()),
    ...keys.map((k) => settle(`oi history ${k}`, fetchOiHistory(OI_SLUGS[k]))),
  ])

  const history = new Map<string, ShareDay>()
  keys.forEach((k, i) => {
    for (const [d, oi] of histories[i] ?? []) {
      if (d < overview.launch || d > ctx.today) continue
      const row = history.get(d) ?? { d }
      row[k] = round(oi)
      history.set(d, row)
    }
  })
  // DefiLlama's QFEX series is about half the exchange's own figure and has gaps, so QFEX uses its own daily OI.
  for (const r of daily) {
    const row = history.get(r.d) ?? { d: r.d }
    row.qfex = r.oi
    history.set(r.d, row)
  }
  const latest = (i: number) => {
    const h = histories[i]
    if (!h?.size) return null
    const lastDay = [...h.keys()].sort().pop() as string
    return round(h.get(lastDay) ?? 0)
  }

  const xyzOi = xyz ? xyz.reduce((a, x) => a + x.oi, 0) : null
  const xyzVol = xyz ? xyz.reduce((a, x) => a + x.vol24h, 0) : null
  const venues: Venue[] = [
    { key: 'qfex', name: 'QFEX', rwaOnly: true, rwaOi: overview.oi, rwaVol24h: overview.vol24h, source: 'QFEX API' },
    { key: 'xyz', name: 'trade.xyz', rwaOnly: true, rwaOi: xyzOi === null ? null : round(xyzOi), rwaVol24h: xyzVol === null ? null : round(xyzVol), source: 'Hyperliquid API' },
    { key: 'ostium', name: 'Ostium', rwaOnly: true, rwaOi: latest(keys.indexOf('ostium')), rwaVol24h: null, source: 'DefiLlama' },
    { key: 'lighterRh', name: 'Lighter Robinhood perps', rwaOnly: true, rwaOi: latest(keys.indexOf('lighterRh')), rwaVol24h: null, source: 'DefiLlama' },
    {
      key: 'variational',
      name: 'Variational',
      rwaOnly: false,
      rwaOi: variational ? round(variational.oi) : null,
      rwaVol24h: variational ? round(variational.vol24h) : null,
      source: 'Variational API',
    },
  ]

  let overlap: Overlap[] = []
  if (xyz) {
    const { matched, rejected, unmatched } = matchXyz(ctx, xyz)
    diagnostics.overlapRejected = rejected
    diagnostics.overlapMatched = matched.length
    diagnostics.overlapUnmatchedNames = unmatched.length
    overlap = matched
      .map((x) => {
        const m = ctx.markets.find((mm) => mm.ticker === x.ticker)!
        return {
          symbol: x.symbol,
          qfexOi: m.oi,
          xyzOi: round(x.xyz.oi),
          qfexVol24h: m.vol24h,
          xyzVol24h: round(x.xyz.vol24h),
        }
      })
      .sort((a, b) => b.qfexVol24h - a.qfexVol24h)
      .slice(0, OVERLAP_COUNT)
  }

  return { venues, history: [...history.values()].sort((a, b) => a.d.localeCompare(b.d)), overlap }
}
