/**
 * The data contract between the data layer (src/data/**, scripts/**) and the
 * UI (src/app/**, src/components/**). The UI only ever sees a `Snapshot`.
 *
 * Conventions
 * - Money is US dollars, rounded to whole dollars unless noted.
 * - Dates are UTC calendar days as 'YYYY-MM-DD' (`d`). Timestamps are ISO strings.
 * - Rates are percent numbers (12.5 means 12.5%), basis points say `Bps` in the name.
 * - Open interest is one-sided (longs only, which equal shorts on a perp exchange).
 * - `null` means "not available", never zero.
 */

/** QFEX's own categories, with stocks split by the currency they are quoted in. */
export type AssetClass = 'us' | 'world' | 'index' | 'commodity' | 'fx'

/** Where the reference market was when an hour of trading happened. */
export type Session = 'open' | 'extended' | 'overnight' | 'weekend' | 'holiday'

export type DayPoint = { d: string; vol: number; oi: number }

export type Market = {
  /** QFEX ticker, e.g. 'NVDA-USD'. */
  ticker: string
  /** Base symbol, e.g. 'NVDA'. */
  symbol: string
  class: AssetClass
  /** Quote currency, e.g. 'USD', 'KRW'. Non-USD markets are converted to USD. */
  quote: string
  price: number
  /** 24-hour price change in percent, null when QFEX doesn't report one. */
  change24h: number | null
  vol24h: number
  oi: number
  /** Current funding rate, annualised, percent. Null when funding is paused. */
  fundingApr: number | null
  maxLeverage: number | null
  /** Session the reference market is in right now. */
  sessionNow: Session | null
  /** Last 30 complete UTC days of volume, oldest first (sparkline). */
  vol30d: number[]
}

export type Overview = {
  asOf: string
  /** First UTC day with volume. */
  launch: string
  activeMarkets: number
  vol24h: number
  oi: number
  cumulativeVolume: number
  /** Volume of the last 7 / 30 complete days and the same window before it. */
  vol7d: number
  vol7dPrev: number
  vol30d: number
  vol30dPrev: number
  /** OI now vs 7 and 30 days ago (from the daily series). */
  oi7dAgo: number | null
  oi30dAgo: number | null
  /** Volume divided by OI over the last 30 days, a daily average. */
  turnover30d: number | null
  /** Estimated exchange fee income, last 30 days, as a low-high range. See the method page. */
  fees30d: { low: number; high: number } | null
  feesAllTime: { low: number; high: number } | null
}

export type ClassDay = { d: string } & Record<AssetClass, number>

export type ClassTotal = { class: AssetClass; vol24h: number; oi: number; markets: number; vol30d: number }

export type Venue = {
  key: 'qfex' | 'xyz' | 'ostium' | 'lighterRh' | 'variational'
  name: string
  /** True when every market on the venue tracks a non-crypto asset. */
  rwaOnly: boolean
  /** Open interest in non-crypto markets now (one-sided). */
  rwaOi: number | null
  /** 24h volume in non-crypto markets, where the source has it. */
  rwaVol24h: number | null
  source: string
}

export type ShareDay = { d: string } & Partial<Record<Venue['key'], number>>

/** One ticker listed on both QFEX and trade.xyz. */
export type Overlap = {
  symbol: string
  qfexOi: number
  xyzOi: number
  qfexVol24h: number
  xyzVol24h: number
}

export type Share = {
  venues: Venue[]
  /** Daily OI by venue from DefiLlama, venues that list only non-crypto markets. */
  history: ShareDay[]
  overlap: Overlap[]
}

export type HourCell = {
  /** 0 = Monday ... 6 = Sunday, in New York time. */
  dow: number
  /** 0-23, New York time. */
  hour: number
  /** Average dollar volume traded in this hour of the week. */
  vol: number
}

export type Hours = {
  /** The window measured. */
  from: string
  to: string
  /** How many markets were measured (the busiest by volume). */
  markets: number
  /** Dollar volume and share by session. */
  bySession: { session: Session; vol: number; share: number }[]
  /** Share of volume traded while each class's reference market was closed. */
  closedShareByClass: { class: AssetClass; share: number; vol: number }[]
  heatmap: HourCell[]
  /** Daily volume split into reference-market-open vs closed. */
  daily: { d: string; open: number; closed: number }[]
}

/** One market over one weekend. Moves are percent from Friday's close. */
export type WeekendPoint = {
  symbol: string
  /** Friday of the weekend, 'YYYY-MM-DD'. */
  week: string
  /** QFEX price on Sunday afternoon vs Friday's close. */
  weekendMove: number
  /** QFEX price 30 minutes after Monday's open vs Friday's close. */
  mondayMove: number
}

export type Weekend = {
  points: WeekendPoint[]
  n: number
  /** Share of weekends where the weekend move had the same sign as Monday's move (moves under 0.1% excluded). */
  directionHitRate: number | null
  /** Pearson correlation between weekend and Monday moves. */
  correlation: number | null
  /** Median absolute gap between weekend and Monday moves, percent points. */
  medianError: number | null
}

export type ExecutionRow = {
  symbol: string
  venue: 'qfex' | 'xyz'
  spreadBps: number | null
  /** Slippage plus taker fee to buy $10k / $100k at once, basis points. */
  cost10kBps: number | null
  cost100kBps: number | null
  takerFeeBps: number | null
  /** Dollars resting within 10 bps of mid, both sides. */
  depth10Bps: number | null
}

export type Execution = { asOf: string; reads: number; rows: ExecutionRow[] }

export type Funding = {
  /** Count of markets by funding bucket, annualised percent. */
  buckets: { label: string; from: number; to: number; count: number }[]
  /** OI-weighted average funding, annualised percent. */
  oiWeightedApr: number | null
  /** 3-month US Treasury bill yield, percent, for comparison. */
  tbill: number | null
}

export type Trader = {
  rank: number
  name: string | null
  pnl: number
  returnPct: number | null
  startEquity: number
  endEquity: number
}

export type Traders = {
  duration: string
  from: string
  to: string
  rows: Trader[]
  /** Sum across the list. */
  totalPnl: number
  totalEquity: number
  profitable: number
}

export type CalendarEvent = {
  date: string
  /** Release time if known, ISO. */
  at: string | null
  kind: 'earnings' | 'economic'
  title: string
  /** QFEX ticker for earnings on a listed market. */
  ticker: string | null
  vol24h: number | null
  oi: number | null
}

export type Snapshot = {
  asOf: string
  overview: Overview
  daily: DayPoint[]
  classDaily: ClassDay[]
  classes: ClassTotal[]
  markets: Market[]
  share: Share | null
  hours: Hours | null
  weekend: Weekend | null
  execution: Execution | null
  funding: Funding | null
  traders: Traders | null
  calendar: CalendarEvent[] | null
}
