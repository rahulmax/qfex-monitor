import { getJson } from './http'

/** Hyperliquid answers 429 under bursts; wait it out rather than drop data. */
const PATIENT = { retries: 7, backoffMs: 500 } as const

const INFO = 'https://api.hyperliquid.xyz/info'

/** Hyperliquid base perp taker rate at the lowest volume tier, in bps. */
export const HL_BASE_TAKER_BPS = 4.5

export type XyzAsset = {
  /** Name without the 'xyz:' prefix. */
  symbol: string
  coin: string
  /** One-sided OI in USD (base units times mark price). */
  oi: number
  vol24h: number
  markPx: number
  /** Estimated taker fee at the base tier, bps, or null if the fee scale is unknown. */
  takerFeeBps: number | null
}

type Meta = { universe: { name: string; growthMode?: string; deployerFeeScale?: string; isDelisted?: boolean }[] }
type Ctx = { openInterest: string; markPx: string; dayNtlVlm: string }

/**
 * HIP-3 fee estimate: the base taker rate, doubled at the default deployer fee scale of 1
 * (protocol fee plus an equal deployer share; above 1 the protocol fee rises to match),
 * then cut by 90% when growth mode is on. Higher volume tiers and staking discounts are ignored.
 */
const estimateTakerBps = (growthMode: string | undefined, scaleRaw: string | undefined): number | null => {
  const scale = Number(scaleRaw)
  if (!Number.isFinite(scale) || scaleRaw === undefined) return null
  const total = HL_BASE_TAKER_BPS * (scale <= 1 ? 1 + scale : 2 * scale)
  return growthMode === 'enabled' ? total * 0.1 : total
}

export const fetchXyz = async (): Promise<XyzAsset[]> => {
  const [meta, ctxs] = await getJson<[Meta, Ctx[]]>(INFO, {
    method: 'POST',
    body: { type: 'metaAndAssetCtxs', dex: 'xyz' },
    ...PATIENT,
  })
  const out: XyzAsset[] = []
  meta.universe.forEach((u, i) => {
    const ctx = ctxs[i]
    if (!ctx || u.isDelisted) return
    const markPx = Number(ctx.markPx)
    out.push({
      symbol: u.name.replace(/^xyz:/, ''),
      coin: u.name,
      oi: Number(ctx.openInterest) * markPx,
      vol24h: Number(ctx.dayNtlVlm),
      markPx,
      takerFeeBps: estimateTakerBps(u.growthMode, u.deployerFeeScale),
    })
  })
  return out
}

export type HlCandle = { t: number; usd: number }

/** Candles for one coin, with dollar volume approximated as base volume x close. */
export const fetchHlCandles = async (coin: string, interval: '1h' | '1d', fromMs: number, toMs: number): Promise<HlCandle[]> => {
  const rows = await getJson<{ t: number; c: string; v: string }[]>(INFO, {
    method: 'POST',
    body: { type: 'candleSnapshot', req: { coin, interval, startTime: fromMs, endTime: toMs } },
    ...PATIENT,
  })
  return rows.map((r) => ({ t: r.t, usd: Number(r.v) * Number(r.c) })).filter((r) => Number.isFinite(r.usd))
}

export type L2Book = { bids: [number, number][]; asks: [number, number][] }

/** Order book levels as [price, size in base units], best first. */
export const fetchL2 = async (coin: string, nSigFigs?: 2 | 3 | 4 | 5): Promise<L2Book> => {
  const res = await getJson<{ levels: [{ px: string; sz: string }[], { px: string; sz: string }[]] }>(INFO, {
    method: 'POST',
    body: nSigFigs ? { type: 'l2Book', coin, nSigFigs } : { type: 'l2Book', coin },
    ...PATIENT,
  })
  const conv = (side: { px: string; sz: string }[]) => side.map((l) => [Number(l.px), Number(l.sz)] as [number, number])
  return { bids: conv(res.levels[0]), asks: conv(res.levels[1]) }
}
