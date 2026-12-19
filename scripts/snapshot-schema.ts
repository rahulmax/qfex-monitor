import { z } from 'zod'
import type { Snapshot } from '../src/data/types'

const cls = z.enum(['us', 'world', 'index', 'commodity', 'fx'])
const session = z.enum(['open', 'extended', 'overnight', 'weekend', 'holiday'])
const venueKey = z.enum(['qfex', 'xyz', 'ostium', 'lighterRh', 'variational'])
const n = z.number().finite()
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const range = z.object({ low: n, high: n })
const change = z.object({ wow: n.nullable(), mom: n.nullable() })
const openClosed = z.array(z.object({ d: day, open: n, closed: n }))
const classValueDay = z.object({
  d: day,
  all: n.nullable().optional(),
  us: n.nullable().optional(),
  world: n.nullable().optional(),
  index: n.nullable().optional(),
  commodity: n.nullable().optional(),
  fx: n.nullable().optional(),
})
const minMax = z.object({ min: n, max: n }).nullable()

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
    oiSeriesLatest: n,
    oiSeriesLatestDay: day,
    oi7dAgo: n.nullable(),
    oi30dAgo: n.nullable(),
    oiChange7dPct: n.nullable(),
    oiChange30dPct: n.nullable(),
    turnover30d: n.nullable(),
    fees30d: range.nullable(),
    feesAllTime: range.nullable(),
    growth: z.object({ volume: change, oi: change, activeMarkets: change, fees: change, feesLow: change }),
    concentration: z.object({ top10OiShare: n, top10VolShare: n, marketsUnder1mOi: n, marketsTotal: n }),
    volumeNote: z.object({
      candleDiscrepancy: z.object({ from: day, to: day, days: n }).nullable(),
      localCurrencyExcessRemoved: n,
    }),
  }),
  daily: z.array(z.object({ d: day, vol: n, oi: n, vol7dAvg: n.nullable() })),
  classDaily: z.array(z.object({ d: day, us: n, world: n, index: n, commodity: n, fx: n })),
  classes: z.array(z.object({ class: cls, vol24h: n, oi: n, markets: n, vol30d: n, volShare30dPct: n, oiSharePct: n })),
  markets: z.array(
    z.object({
      ticker: z.string(),
      symbol: z.string(),
      class: cls,
      quote: z.string(),
      price: n,
      localPrice: n,
      change24h: n.nullable(),
      vol24h: n,
      oi: n,
      fundingApr: n.nullable(),
      fundingHoursPerWeek: n,
      fundingPaused: z.boolean(),
      maxLeverage: n.nullable(),
      sessionNow: session.nullable(),
      oiShare: n,
      vol7dChange: n.nullable(),
      firstTraded: day.nullable(),
      vol30d: z.array(n).length(30),
      longs: n.nullable(),
      shorts: n.nullable(),
      net7d: n.nullable(),
    }),
  ),
  share: z
    .object({
      venues: z.array(
        z.object({ key: venueKey, name: z.string(), rwaOnly: z.boolean(), rwaOi: n.nullable(), rwaVol24h: n.nullable(), source: z.string(), oiBasis: z.string(), inHistory: z.boolean() }),
      ),
      history: z.array(z.object({ d: day }).catchall(n)),
      historyNote: z.string(),
      historyLatestDay: day.nullable(),
      historyLatestQfexShare: n.nullable(),
      headlineQfexShare: n.nullable(),
      classificationRule: z.string(),
      overlap: z.array(z.object({ symbol: z.string(), qfexOi: n, xyzOi: n, qfexVol24h: n, xyzVol24h: n })),
      twins: z.array(z.object({ ticker: z.string(), coin: z.string() })).optional(),
      xyzMarkets: n.nullable(),
      xyzVolume: z
        .object({
          universe: z.literal('all'),
          days: z.array(z.object({ d: day, qfex: n, xyz: n, qfexShare: n })),
          qfexShare30d: n.nullable(),
          qfexShare30dPrev: n.nullable(),
          qfexShare7d: n.nullable(),
          markets: n,
        })
        .nullable(),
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
      daily: openClosed,
      excludedMarkets: z.array(z.string()),
      method: z.string(),
      vsXyz: z
        .object({
          tickers: z.array(z.string()),
          qfexClosedShare: n,
          xyzClosedShare: n,
          xyzDaily: openClosed,
          qfexDaily: openClosed,
        })
        .nullable(),
    })
    .nullable(),
  weekend: z
    .object({
      points: z.array(z.object({ symbol: z.string(), week: day, weekendMove: n, mondayMove: n })),
      n,
      weekends: n,
      markets: n,
      excluded: z.array(z.string()),
      sundayTime: z.string(),
      perWeekend: z.array(z.object({ week: day, n, hitRate: n.nullable(), meanWeekend: n, meanMonday: n })),
      slope: n.nullable(),
      intercept: n.nullable(),
      leaveOneOut: z.object({ hitRate: minMax, correlation: minMax, slope: minMax, residualCorrelation: minMax }),
      residualCorrelation: n.nullable(),
      directionHitRate: n.nullable(),
      correlation: n.nullable(),
      medianError: n.nullable(),
    })
    .nullable(),
  execution: z
    .object({
      asOf: z.string(),
      reads: n,
      readGapMs: n,
      feeBasis: z.object({ qfex: z.string(), xyz: z.string() }),
      closedAtSampleShare: n.nullable(),
      rows: z.array(
        z.object({
          symbol: z.string(),
          venue: z.enum(['qfex', 'xyz']),
          spreadBps: n.nullable(),
          cost10kBps: n.nullable(),
          cost100kBps: n.nullable(),
          takerFeeBps: n.nullable(),
          depth10Bps: n.nullable(),
          depthLowerBound: z.boolean(),
          cost100kLowerBound: z.boolean(),
          cost10kLowerBound: z.boolean(),
          session: session.nullable(),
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
        z.object({ rank: n, name: z.string().nullable(), pnl: n, returnPct: n.nullable(), startEquity: n.nullable(), endEquity: n.nullable() }),
      ),
      totalPnl: n,
      totalEquity: n.nullable(),
      profitable: n,
      returnPctBasis: z.string(),
      profitableOnly: z.boolean(),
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
  calendarMeta: z.object({ stale: z.boolean(), fetchedAt: z.string().nullable(), from: day, to: day }).nullable(),
  listings: z.array(z.object({ d: day, markets: n })),
  milestones: z.array(z.object({ d: day, class: cls.nullable(), markets: n.nullable() })),
  flows: z
    .object({
      from: day,
      to: day,
      days: z.array(z.object({ d: day, longs: n, shorts: n, buy: n, sell: n })),
      buyShare7d: z.array(classValueDay),
      concentration: z.array(z.object({ d: day, vol7d: n.nullable(), oi: n.nullable() })),
      turnover7d: z.array(classValueDay),
      oiCheckPct: n.nullable(),
    })
    .nullable(),
  premium: z
    .object({
      from: day,
      to: day,
      markets: n,
      dropped: n,
      sessions: z.array(z.object({ session, hours: n, medianAbsBps: n, p90AbsBps: n, meanBps: n })),
    })
    .nullable(),
  staleSections: z.array(z.string()),
  staleAsOf: z.record(z.string(), z.string()).optional(),
})

/** Compile-time check that the schema output is assignable to the contract. */
export const asSnapshot = (value: unknown): Snapshot => snapshotSchema.parse(value) as Snapshot
