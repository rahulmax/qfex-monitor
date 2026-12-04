import { z } from 'zod'
import type { Snapshot } from '../src/data/types'

const cls = z.enum(['us', 'world', 'index', 'commodity', 'fx'])
const session = z.enum(['open', 'extended', 'overnight', 'weekend', 'holiday'])
const venueKey = z.enum(['qfex', 'xyz', 'ostium', 'lighterRh', 'variational'])
const n = z.number().finite()
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const range = z.object({ low: n, high: n })

export const snapshotSchema = z.object({
  asOf: z.string(),
  overview: z.object({
    asOf: z.string(),
    launch: day,
    activeMarkets: n,
    vol24h: n,
    oi: n,
    cumulativeVolume: n,
    vol7d: n,
    vol7dPrev: n,
    vol30d: n,
    vol30dPrev: n,
    oi7dAgo: n.nullable(),
    oi30dAgo: n.nullable(),
    turnover30d: n.nullable(),
    fees30d: range.nullable(),
    feesAllTime: range.nullable(),
  }),
  daily: z.array(z.object({ d: day, vol: n, oi: n })),
  classDaily: z.array(z.object({ d: day, us: n, world: n, index: n, commodity: n, fx: n })),
  classes: z.array(z.object({ class: cls, vol24h: n, oi: n, markets: n, vol30d: n })),
  markets: z.array(
    z.object({
      ticker: z.string(),
      symbol: z.string(),
      class: cls,
      quote: z.string(),
      price: n,
      change24h: n.nullable(),
      vol24h: n,
      oi: n,
      fundingApr: n.nullable(),
      maxLeverage: n.nullable(),
      sessionNow: session.nullable(),
      vol30d: z.array(n).length(30),
    }),
  ),
  share: z
    .object({
      venues: z.array(
        z.object({ key: venueKey, name: z.string(), rwaOnly: z.boolean(), rwaOi: n.nullable(), rwaVol24h: n.nullable(), source: z.string() }),
      ),
      history: z.array(z.object({ d: day }).catchall(n)),
      overlap: z.array(z.object({ symbol: z.string(), qfexOi: n, xyzOi: n, qfexVol24h: n, xyzVol24h: n })),
    })
    .nullable(),
  hours: z
    .object({
      from: day,
      to: day,
      markets: n,
      bySession: z.array(z.object({ session, vol: n, share: n })),
      closedShareByClass: z.array(z.object({ class: cls, share: n, vol: n })),
      heatmap: z.array(z.object({ dow: n, hour: n, vol: n })).length(168),
      daily: z.array(z.object({ d: day, open: n, closed: n })),
    })
    .nullable(),
  weekend: z
    .object({
      points: z.array(z.object({ symbol: z.string(), week: day, weekendMove: n, mondayMove: n })),
      n,
      directionHitRate: n.nullable(),
      correlation: n.nullable(),
      medianError: n.nullable(),
    })
    .nullable(),
  execution: z
    .object({
      asOf: z.string(),
      reads: n,
      rows: z.array(
        z.object({
          symbol: z.string(),
          venue: z.enum(['qfex', 'xyz']),
          spreadBps: n.nullable(),
          cost10kBps: n.nullable(),
          cost100kBps: n.nullable(),
          takerFeeBps: n.nullable(),
          depth10Bps: n.nullable(),
        }),
      ),
    })
    .nullable(),
  funding: z
    .object({
      buckets: z.array(z.object({ label: z.string(), from: n, to: n, count: n })),
      oiWeightedApr: n.nullable(),
      tbill: n.nullable(),
    })
    .nullable(),
  traders: z
    .object({
      duration: z.string(),
      from: z.string(),
      to: z.string(),
      rows: z.array(
        z.object({ rank: n, name: z.string().nullable(), pnl: n, returnPct: n.nullable(), startEquity: n, endEquity: n }),
      ),
      totalPnl: n,
      totalEquity: n,
      profitable: n,
    })
    .strict()
    .nullable(),
  calendar: z
    .array(
      z.object({
        date: day,
        at: z.string().nullable(),
        kind: z.enum(['earnings', 'economic']),
        title: z.string(),
        ticker: z.string().nullable(),
        vol24h: n.nullable(),
        oi: n.nullable(),
      }),
    )
    .nullable(),
})

/** Compile-time check that the schema output is assignable to the contract. */
export const asSnapshot = (value: unknown): Snapshot => snapshotSchema.parse(value) as Snapshot
