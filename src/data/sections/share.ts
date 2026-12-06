import { round, sum } from '../stats'
import { fetchOiHistory, OI_SLUGS } from '../sources/defillama'
import { fetchHlCandles, type XyzAsset } from '../sources/hyperliquid'
import { fetchLighterRwa } from '../sources/lighter'
import { cachedSection, SIX_HOURS } from '../cache'
import { poolSettled } from '../sources/http'
import { addDays, startOfUtcDay, utcDay } from '../sources/time'
import { fetchVariationalRwa } from '../sources/variational'
import { diagnostics, type Ctx } from '../context'
import type { DayPoint, Overlap, Overview, Share, ShareDay, Venue, XyzVolume } from '../types'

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

const RULE =
  'Classified by the underlying asset, not the wrapper. Tokenized gold (PAXG, XAUT) counts as non-crypto, like the crypto-linked stocks QFEX lists (COIN, MSTR, IBIT). Pre-IPO names count as non-crypto.'

const HISTORY_KEYS = ['xyz', 'ostium'] as const
/** A venue series older than this, against QFEX's last day, is stale. */
const MAX_STALE_DAYS = 3

/** Daily dollar volume for every trade.xyz market, summed. Hyperliquid reports base volume, so dollars are base x close. */
const buildXyzVolume = async (ctx: Ctx, xyz: XyzAsset[], daily: DayPoint[]): Promise<XyzVolume | null> => {
  const from = Date.parse(`${daily[0].d}T00:00:00Z`)
  const to = startOfUtcDay(ctx.now)
  // A partial total would understate trade.xyz and flatter QFEX, so one failed market means no series.
  // Daily totals through yesterday are history, so they are cached for six hours (per UTC day).
  const totals = await cachedSection(['xyz-daily-volume', daily[0].d, utcDay(to), String(xyz.length)], SIX_HOURS, async () => {
    const rows = await poolSettled(xyz, 3, (a) => fetchHlCandles(a.coin, '1d', from, to))
    const failed = rows.filter((r) => r === null).length
    diagnostics.xyzVolumeFailedMarkets = failed
    if (failed > 0) throw new Error(`trade.xyz candles failed for ${failed} markets`)
    const byDay: Record<string, number> = {}
    for (const r of rows) {
      for (const c of r ?? []) {
        if (c.t >= to) continue
        const d = utcDay(c.t)
        byDay[d] = (byDay[d] ?? 0) + c.usd
      }
    }
    return byDay
  }).catch(() => null)
  if (!totals) return null
  const xyzByDay = new Map(Object.entries(totals))
  const days = daily
    .filter((r) => xyzByDay.has(r.d))
    .map((r) => {
      const x = xyzByDay.get(r.d) ?? 0
      return { d: r.d, qfex: r.vol, xyz: round(x), qfexShare: r.vol + x > 0 ? round(r.vol / (r.vol + x), 5) : 0 }
    })
  const window = (n: number, back: number) => {
    // By date: the n days ending `back` days before the latest day, and all n must be present.
    const end = addDays(days[days.length - 1].d, -back)
    const start = addDays(end, -(n - 1))
    const rs = days.filter((r) => r.d >= start && r.d <= end)
    const q = sum(rs.map((r) => r.qfex))
    const x = sum(rs.map((r) => r.xyz))
    return q + x > 0 && rs.length === n ? round(q / (q + x), 4) : null
  }
  return {
    universe: 'all',
    days,
    qfexShare7d: window(7, 0),
    qfexShare30d: window(30, 0),
    qfexShare30dPrev: window(30, 30),
    markets: xyz.length,
  }
}

export const buildShare = async (ctx: Ctx, overview: Overview, daily: DayPoint[]): Promise<Share> => {
  const [xyz, variational, lighter, ...histories] = await Promise.all([
    Promise.resolve(ctx.xyz),
    settle('variational', fetchVariationalRwa()),
    settle('lighter', fetchLighterRwa()),
    ...HISTORY_KEYS.map((k) => settle(`oi history ${k}`, fetchOiHistory(OI_SLUGS[k]))),
  ])
  const xyzVolume = xyz ? await settle('xyz volume', buildXyzVolume(ctx, xyz, daily)) : null

  // DefiLlama's Ostium series adds long and short open interest, so it is halved to one side.
  const factor: Record<(typeof HISTORY_KEYS)[number], number> = { xyz: 1, ostium: 0.5 }
  // Stop at QFEX's last complete day, so every venue's latest point is the same date.
  const lastDay = daily[daily.length - 1].d
  const history = new Map<string, ShareDay>()
  HISTORY_KEYS.forEach((k, i) => {
    for (const [d, oi] of histories[i] ?? []) {
      if (d < overview.launch || d > lastDay) continue
      const row = history.get(d) ?? { d }
      row[k] = round(oi * factor[k])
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
    const lastKey = [...h.keys()].filter((k) => k <= lastDay).sort().pop()
    // A series that stopped a few days ago is not "now": better no figure than an old one shown as current.
    if (!lastKey || lastKey < addDays(lastDay, -MAX_STALE_DAYS)) return null
    return round((h.get(lastKey) ?? 0) * factor[HISTORY_KEYS[i]])
  }

  const xyzOi = xyz ? xyz.reduce((a, x) => a + x.oi, 0) : null
  const xyzVol = xyz ? xyz.reduce((a, x) => a + x.vol24h, 0) : null
  const venues: Venue[] = [
    {
      key: 'qfex', name: 'QFEX', rwaOnly: true, rwaOi: overview.oi, rwaVol24h: overview.vol24h, source: 'QFEX API',
      oiBasis: 'Long side of open interest (QFEX reports both sides added together).', inHistory: true,
    },
    {
      key: 'xyz', name: 'trade.xyz', rwaOnly: true, rwaOi: xyzOi === null ? null : round(xyzOi), rwaVol24h: xyzVol === null ? null : round(xyzVol), source: 'Hyperliquid API',
      oiBasis: 'One side: contracts open x mark price.', inHistory: true,
    },
    {
      key: 'ostium', name: 'Ostium', rwaOnly: true, rwaOi: latest(1), rwaVol24h: null, source: 'DefiLlama',
      oiBasis: 'Half of the DefiLlama figure, which adds long and short.', inHistory: true,
    },
    {
      key: 'lighterRh',
      name: 'Lighter (both instances, non-crypto)',
      rwaOnly: true,
      rwaOi: lighter ? round(lighter.oi) : null,
      rwaVol24h: null,
      source: 'Lighter API',
      oiBasis: 'Half of Lighter\'s reported open interest, which adds both sides, summed over its mainnet and Robinhood-chain instances. Only stocks, ETFs, indices, commodities and FX.',
      inHistory: false,
    },
    {
      key: 'variational',
      name: 'Variational',
      rwaOnly: false,
      rwaOi: variational ? round(variational.oi) : null,
      rwaVol24h: variational ? round(variational.vol24h) : null,
      source: 'Variational API',
      oiBasis: 'Average of the long and short sides (the two are not matched), for listings classed as non-crypto by name.',
      inHistory: false,
    },
  ]

  const total = sum(venues.map((v) => v.rwaOi ?? 0))
  const qfexNow = venues[0].rwaOi
  const hist = [...history.values()].sort((a, b) => a.d.localeCompare(b.d))
  // Latest day on which every history venue has a point, so a venue that lags a day is never counted as zero.
  const complete = [...hist].reverse().find((r) => r.qfex != null && HISTORY_KEYS.every((k) => r[k] != null))
  const last = complete && complete.d >= addDays(lastDay, -MAX_STALE_DAYS) ? complete : undefined
  const lastTotal = last ? sum(HISTORY_KEYS.map((k) => last[k] ?? 0)) + (last.qfex ?? 0) : 0
  const allVenuesRead = venues.every((v) => v.rwaOi != null)
  if (!allVenuesRead) diagnostics.venuesMissing = venues.filter((v) => v.rwaOi == null).map((v) => v.key)
  diagnostics.lighter = lighter ? { byInstance: lighter.byInstance, countedAsCrypto: lighter.largeCryptoSymbols, nonCryptoOi: round(lighter.oi), cryptoOiExcluded: round(lighter.cryptoOi), listings: lighter.listings } : null

  let overlap: Overlap[] = []
  let twins: Share['twins'] = []
  if (xyz) {
    const { matched, rejected, unmatched } = matchXyz(ctx, xyz)
    twins = matched.map((x) => ({ ticker: x.ticker, coin: x.xyz.coin })).sort((a, b) => a.ticker.localeCompare(b.ticker))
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

  return {
    venues,
    history: hist,
    historyNote:
      'Lighter and Variational are not in the history: Lighter mixes crypto and stocks and has two instances, and Variational has no history, so neither can be split by day. The history covers QFEX, trade.xyz and Ostium.',
    historyLatestDay: last?.d ?? null,
    historyLatestQfexShare: lastTotal > 0 && last?.qfex != null ? round(last.qfex / lastTotal, 4) : null,
    // A venue that could not be read would count as zero and push QFEX's share up, so publish no
    // headline unless all five venues were read. The committed share then fills in (marked stale).
    headlineQfexShare: allVenuesRead && total > 0 && qfexNow != null ? round(qfexNow / total, 4) : null,
    classificationRule: RULE,
    overlap,
    twins,
    xyzMarkets: xyz ? xyz.length : null,
    xyzVolume,
  }
}
