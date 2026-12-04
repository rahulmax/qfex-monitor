import { median, round } from '../stats'
import { fetchOrderbook, type Book } from '../sources/qfex'
import { fetchL2 } from '../sources/hyperliquid'
import { poolSettled, sleep } from '../sources/http'
import { matchXyz } from './share'
import type { Ctx } from '../context'
import type { Execution, ExecutionRow, Market } from '../types'

const TICKERS = 10
const READS = 3
const READ_GAP_MS = 1000

/**
 * QFEX taker fee in bps at the base tier (tier 5, under $2m effective volume), from docs.qfex.com/qfex/fees.md:
 * 10 bps on stocks, 5 bps on indices, commodities and FX. The lifetime-lowest-tier promotion is ignored,
 * so both venues are compared at their entry rate.
 */
export const qfexTakerBps = (m: Market): number => (m.class === 'us' || m.class === 'world' ? 10 : 5)

const FEE_BASIS = {
  qfex: 'Base tier (tier 5) taker: 10 bps on single stocks, 5 bps on indices, commodities and FX. No volume discounts.',
  xyz: 'Base tier taker: 0.9 bps on growth-mode markets, 9 bps on the rest (Hyperliquid base rate plus deployer share, 90% off in growth mode). No volume or staking discounts.',
}

const SPAN_BPS = 10

type Read = {
  spreadBps: number | null
  cost10k: number | null
  cost100k: number | null
  depth10: number | null
  /** The visible book reaches 10 bps on both sides. */
  reaches: boolean
  full10k: boolean
  full100k: boolean
}

/**
 * Walk the asks to buy `usd` dollars. Returns slippage against mid in bps and whether the visible book
 * could fill it. If it could not, the figure is the slippage on the part that could be filled: a floor.
 */
const buyCostBps = (asks: [number, number][], mid: number, usd: number, fx: number): { bps: number; full: boolean } | null => {
  let left = usd
  let qty = 0
  for (const [px, sz] of asks) {
    const levelUsd = px * sz * fx
    const take = Math.min(left, levelUsd)
    qty += take / (px * fx)
    left -= take
    if (left <= 1e-9) break
  }
  const spent = usd - Math.max(left, 0)
  if (qty <= 0) return null
  const avg = spent / fx / qty
  return { bps: (avg / mid - 1) * 1e4, full: left <= 1e-6 }
}

/** Distance from mid to the furthest visible level on the thinner side, in bps. */
const spanBps = (book: Book, mid: number): number => {
  const bidSpan = book.bids.length ? ((mid - book.bids[book.bids.length - 1][0]) / mid) * 1e4 : 0
  const askSpan = book.asks.length ? ((book.asks[book.asks.length - 1][0] - mid) / mid) * 1e4 : 0
  return Math.min(bidSpan, askSpan)
}

const readBook = (book: Book, fx: number, wide?: Book | null): Read => {
  const bid = book.bids[0]?.[0]
  const ask = book.asks[0]?.[0]
  if (!bid || !ask || ask < bid) {
    return { spreadBps: null, cost10k: null, cost100k: null, depth10: null, reaches: false, full10k: false, full100k: false }
  }
  const mid = (bid + ask) / 2
  // Depth and large-order cost come from the aggregated book when the raw one stops short of 10 bps.
  const deep = wide && spanBps(wide, mid) > spanBps(book, mid) ? wide : book
  const depth =
    deep.bids.filter(([p]) => p >= mid * 0.999).reduce((a, [p, s]) => a + p * s * fx, 0) +
    deep.asks.filter(([p]) => p <= mid * 1.001).reduce((a, [p, s]) => a + p * s * fx, 0)
  const c10 = buyCostBps(book.asks, mid, 10_000, fx) ?? null
  const c100 = buyCostBps(book.asks, mid, 100_000, fx)
  const c100deep = c100 && !c100.full ? buyCostBps(deep.asks, mid, 100_000, fx) : null
  const best100 = c100deep && c100deep.full ? c100deep : c100
  return {
    spreadBps: ((ask - bid) / mid) * 1e4,
    cost10k: c10 ? c10.bps : null,
    cost100k: best100 ? best100.bps : null,
    depth10: depth,
    reaches: spanBps(deep, mid) >= SPAN_BPS,
    full10k: c10?.full ?? false,
    full100k: best100?.full ?? false,
  }
}

/** Aggregated Hyperliquid book that reaches 10 bps, or the widest one available. */
const fetchWideL2 = async (coin: string, raw: Book): Promise<Book | null> => {
  const bid = raw.bids[0]?.[0]
  const ask = raw.asks[0]?.[0]
  if (!bid || !ask) return null
  const mid = (bid + ask) / 2
  if (spanBps(raw, mid) >= SPAN_BPS) return null
  let best: Book | null = null
  for (const sf of [5, 4, 3] as const) {
    const b = await fetchL2(coin, sf)
    if (!best || spanBps(b, mid) > spanBps(best, mid)) best = b
    if (spanBps(b, mid) >= SPAN_BPS) break
  }
  return best
}

const med = (reads: (number | null)[]): number | null => {
  const m = median(reads.filter((x): x is number => x !== null))
  return m === null ? null : m
}

export const buildExecution = async (ctx: Ctx): Promise<Execution> => {
  const xyz = ctx.xyz
  if (!xyz) throw new Error('trade.xyz assets unavailable')
  const { matched } = matchXyz(ctx, xyz)
  const byTicker = new Map(ctx.markets.map((m) => [m.ticker, m]))
  const picks = matched
    .map((x) => ({ ...x, market: byTicker.get(x.ticker)! }))
    .sort((a, b) => b.market.vol24h - a.market.vol24h)
    .slice(0, TICKERS)

  const reads: { qfex: Read[]; xyz: Read[] }[] = picks.map(() => ({ qfex: [], xyz: [] }))
  for (let r = 0; r < READS; r += 1) {
    if (r > 0) await sleep(READ_GAP_MS)
    await poolSettled(picks, 8, async (p, i) => {
      const [q, x] = await Promise.all([
        fetchOrderbook(p.ticker).catch(() => null),
        fetchL2(p.xyz.coin).catch(() => null),
      ])
      if (q) reads[i].qfex.push(readBook(q, ctx.fxOf(p.ticker)))
      if (x) {
        try {
          reads[i].xyz.push(readBook(x, 1, await fetchWideL2(p.xyz.coin, x)))
        } catch {
          // The aggregated book failed after retries: drop this read rather than call a book short that is not.
        }
      }
    })
  }

  const rows: ExecutionRow[] = []
  picks.forEach((p, i) => {
    const venues = [
      { venue: 'qfex' as const, rs: reads[i].qfex, fee: qfexTakerBps(p.market) },
      { venue: 'xyz' as const, rs: reads[i].xyz, fee: p.xyz.takerFeeBps },
    ]
    for (const { venue, rs, fee } of venues) {
      if (!rs.length) continue
      const withFee = (v: number | null) => (v === null || fee === null ? null : round(v + fee, 2))
      const spread = med(rs.map((r) => r.spreadBps))
      const depth = med(rs.map((r) => r.depth10))
      rows.push({
        symbol: p.symbol,
        venue,
        spreadBps: spread === null ? null : round(spread, 2),
        cost10kBps: withFee(med(rs.map((r) => r.cost10k))),
        cost100kBps: withFee(med(rs.map((r) => r.cost100k))),
        takerFeeBps: fee === null ? null : round(fee, 2),
        depth10Bps: depth === null ? null : round(depth),
        depthLowerBound: rs.some((r) => !r.reaches),
        cost10kLowerBound: rs.some((r) => !r.full10k),
        cost100kLowerBound: rs.some((r) => !r.full100k),
        session: p.market.sessionNow,
      })
    }
  })
  if (!rows.length) throw new Error('no order books read')
  const sessions = picks.map((p) => p.market.sessionNow).filter((x) => x !== null)
  return {
    asOf: new Date().toISOString(),
    reads: READS,
    readGapMs: READ_GAP_MS,
    rows,
    feeBasis: FEE_BASIS,
    closedAtSampleShare: sessions.length ? round(sessions.filter((x) => x !== 'open').length / sessions.length, 3) : null,
  }
}
