import { median, round } from '../stats'
import { fetchOrderbook, type Book } from '../sources/qfex'
import { fetchL2, fetchXyz } from '../sources/hyperliquid'
import { poolSettled, sleep } from '../sources/http'
import { matchXyz } from './share'
import type { Ctx } from '../context'
import type { Execution, ExecutionRow, Market } from '../types'

const TICKERS = 10
const READS = 3
const READ_GAP_MS = 1000

/** Products on the QFEX fee page that depositors get at the lowest tier for life. */
const QFEX_LISTED = new Set([
  'USA500', 'US500', 'SKHYNIX', 'US100', 'SPCX', 'SNDK', 'GOOGL', 'NVDA', 'MU', 'SKHY', 'INTC', 'SAMSUNG',
  'NBIS', 'CRCL', 'CBRS', 'META', 'TSLA', 'MRVL', 'AAPL', 'AMZN', 'MSFT', 'MSTR',
])

/** QFEX taker fee in bps: lowest tier on listed products, otherwise the base tier (tier 5). */
export const qfexTakerBps = (m: Market): number => {
  const stock = m.class === 'us' || m.class === 'world'
  if (QFEX_LISTED.has(m.symbol)) return stock ? 1.5 : 0.6
  return stock ? 10 : 5
}

type Read = { spreadBps: number | null; cost10k: number | null; cost100k: number | null; depth10: number | null }

/** Walk the asks to buy `usd` dollars. Returns slippage against mid in bps, or null if the book is too thin. */
const buyCostBps = (asks: [number, number][], mid: number, usd: number, fx: number): number | null => {
  let left = usd
  let qty = 0
  for (const [px, sz] of asks) {
    const levelUsd = px * sz * fx
    const take = Math.min(left, levelUsd)
    qty += take / (px * fx)
    left -= take
    if (left <= 1e-9) break
  }
  if (left > 1e-6 || qty <= 0) return null
  const avg = (usd / fx) / qty
  return (avg / mid - 1) * 1e4
}

const readBook = (book: Book, fx: number): Read => {
  const bid = book.bids[0]?.[0]
  const ask = book.asks[0]?.[0]
  if (!bid || !ask || ask < bid) return { spreadBps: null, cost10k: null, cost100k: null, depth10: null }
  const mid = (bid + ask) / 2
  const depth = (
    book.bids.filter(([p]) => p >= mid * 0.999).reduce((a, [p, s]) => a + p * s * fx, 0) +
    book.asks.filter(([p]) => p <= mid * 1.001).reduce((a, [p, s]) => a + p * s * fx, 0)
  )
  return {
    spreadBps: ((ask - bid) / mid) * 1e4,
    cost10k: buyCostBps(book.asks, mid, 10_000, fx),
    cost100k: buyCostBps(book.asks, mid, 100_000, fx),
    depth10: depth,
  }
}

const med = (reads: (number | null)[]): number | null => {
  const m = median(reads.filter((x): x is number => x !== null))
  return m === null ? null : m
}

export const buildExecution = async (ctx: Ctx): Promise<Execution> => {
  const xyz = await fetchXyz()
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
      if (x) reads[i].xyz.push(readBook(x, 1))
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
      })
    }
  })
  if (!rows.length) throw new Error('no order books read')
  return { asOf: new Date().toISOString(), reads: READS, rows }
}
