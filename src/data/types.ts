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

export type DayPoint = {
  d: string
  vol: number
  /** One-sided open interest at the close of the day. */
  oi: number
  /** Trailing 7-day mean of `vol` (this day and the six before). Null for the first six days. */
  vol7dAvg: number | null
}

export type Market = {
  /** QFEX ticker, e.g. 'NVDA-USD'. */
  ticker: string
  /** Base symbol, e.g. 'NVDA'. */
  symbol: string
  class: AssetClass
  /** Quote currency, e.g. 'USD', 'KRW'. Non-USD markets are converted to USD. */
  quote: string
  /** Always US dollars, for every market. */
  price: number
  /** Price in the market's own quote currency (same as `price` for USD markets). */
  localPrice: number
  /** 24-hour price change in percent, null when QFEX doesn't report one. */
  change24h: number | null
  vol24h: number
  oi: number
  /**
   * Funding, annualised, percent: hourly rate x funding hours per week x 52.18. Funding only accrues
   * in the market's funding hours (see `fundingHoursPerWeek`). Null when no rate is available.
   */
  fundingApr: number | null
  /** Hours per week funding accrues (168 when QFEX lists no schedule). */
  fundingHoursPerWeek: number
  /** True when funding is paused right now, so `fundingApr` is the last rate from while it was running. */
  fundingPaused: boolean
  maxLeverage: number | null
  /** Session the reference market is in right now. Null for markets with no reference market (pre-IPO names). */
  sessionNow: Session | null
  /** This market's share of total open interest, fraction 0-1. */
  oiShare: number
  /** Volume of the last 7 complete days vs the 7 before, percent. Null when the earlier week had none. */
  vol7dChange: number | null
  /** First UTC day with volume, 'YYYY-MM-DD'. Null if it never traded in the window. */
  firstTraded: string | null
  /** Last 30 complete UTC days of volume, oldest first (sparkline). */
  vol30d: number[]
  /** Accounts holding a long / a short position in this market now. Null when QFEX reports none. */
  longs: number | null
  shorts: number | null
  /** Taker buy minus taker sell notional over the last 7 complete days, USD. */
  net7d: number | null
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
  /**
   * OI from the daily series, like with like: the close of the latest complete day, and the close 7 and
   * 30 days before it. `oi` above is the live figure from /md/contracts and is the headline; it runs a
   * little off the series close because the series is a day-end snapshot.
   */
  oiSeriesLatest: number
  oiSeriesLatestDay: string
  oi7dAgo: number | null
  oi30dAgo: number | null
  /** `oiSeriesLatest` vs `oi7dAgo` / `oi30dAgo`, percent. */
  oiChange7dPct: number | null
  oiChange30dPct: number | null
  growth: Growth
  concentration: Concentration
  /** What the volume totals do and do not include, for the Method page. */
  volumeNote: VolumeNote
  /** Volume divided by OI over the last 30 days, a daily average. */
  turnover30d: number | null
  /** Estimated exchange fee income, last 30 days, as a low-high range. See the method page. */
  fees30d: { low: number; high: number } | null
  feesAllTime: { low: number; high: number } | null
}

/** Percent change. `wow` is the last 7 days vs the 7 before, `mom` the last 30 vs the 30 before. */
export type Change = { wow: number | null; mom: number | null }

export type Growth = {
  volume: Change
  /** Series close vs 7 / 30 days earlier. */
  oi: Change
  /** Currently active markets that had already traded 7 / 30 days ago, vs today. */
  activeMarkets: Change
  /** Midpoint of the estimated fee range. */
  fees: Change
  /** Low end of the estimated fee range. */
  feesLow: Change
}

export type Concentration = {
  /** Share of total OI held by the ten biggest markets, fraction 0-1. */
  top10OiShare: number
  top10VolShare: number
  marketsUnder1mOi: number
  marketsTotal: number
}

export type VolumeNote = {
  /**
   * Days on which per-market candle volume is about 10x the exchange's daily series (the candles
   * and the series disagree by an exact factor; the series is used for all totals).
   */
  candleDiscrepancy: { from: string; to: string; days: number } | null
  /** Dollars of local-currency volume (won, yen, krona) taken out of the daily series, all time. */
  localCurrencyExcessRemoved: number
}

export type ClassDay = { d: string } & Record<AssetClass, number>

export type ClassTotal = {
  class: AssetClass
  vol24h: number
  oi: number
  markets: number
  vol30d: number
  /** Share of 30-day volume, percent, one decimal. Across classes these add up to exactly 100.0. */
  volShare30dPct: number
  /** Share of OI, percent, one decimal. Adds up to exactly 100.0. */
  oiSharePct: number
}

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
  /** What "open interest" means for this venue in the numbers above, in words. */
  oiBasis: string
  /** True when the venue's daily OI is in `Share.history`. */
  inHistory: boolean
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

/** Daily dollar volume, QFEX vs trade.xyz (all trade.xyz markets, from Hyperliquid daily candles; USD = base volume x close). */
export type VolumeVenueDay = { d: string; qfex: number; xyz: number; qfexShare: number }

export type XyzVolume = {
  /** 'all' trade.xyz markets, or 'overlap' = only the tickers QFEX also lists. */
  universe: 'all'
  days: VolumeVenueDay[]
  /** Share over the last 30 / previous 30 days, fraction 0-1. */
  qfexShare30d: number | null
  qfexShare30dPrev: number | null
  /** Trailing-7-day QFEX share, fraction 0-1. */
  qfexShare7d: number | null
  /** trade.xyz markets that have candles. */
  markets: number
}

export type Share = {
  venues: Venue[]
  /** Daily OI by venue from DefiLlama (QFEX from QFEX's own series). Only venues with `inHistory`. */
  history: ShareDay[]
  /** Why a venue is not in `history` (Lighter mixes crypto and stocks and the history cannot be split). */
  historyNote: string
  /** Day of the latest `history` point. The headline share uses live OI instead; both are shown if they differ. */
  historyLatestDay: string | null
  /** QFEX share of tracked OI from the latest history point, fraction 0-1. */
  historyLatestQfexShare: number | null
  /** QFEX share of tracked OI from live OI (the headline), fraction 0-1. */
  headlineQfexShare: number | null
  /** Rule for tokenized gold and similar (XAUT, PAXG) and crypto-linked stocks. */
  classificationRule: string
  overlap: Overlap[]
  /**
   * Every active QFEX market with a price-checked twin on trade.xyz, and the twin's Hyperliquid coin
   * ('xyz:SP500'). Missing in snapshots written before 2026-12-06.
   */
  twins?: { ticker: string; coin: string }[]
  /** Live trade.xyz markets listed now (not the count that returned candles). Null if trade.xyz could not be read. */
  xyzMarkets: number | null
  xyzVolume: XyzVolume | null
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
  /** Markets left out because they have no reference market that closes (pre-IPO names, always open). */
  excludedMarkets: string[]
  /** How an hour that straddles a session change is counted. */
  method: string
  /** Same measure for trade.xyz on the tickers both venues list, same window, same session logic. */
  vsXyz: HoursVsXyz | null
}

export type HoursVsXyz = {
  /** Tickers measured on both venues. */
  tickers: string[]
  qfexClosedShare: number
  xyzClosedShare: number
  /** Daily open vs closed dollars, trade.xyz. */
  xyzDaily: { d: string; open: number; closed: number }[]
  /** Same tickers on QFEX, daily. */
  qfexDaily: { d: string; open: number; closed: number }[]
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
  /** Number of weekends measured. */
  weekends: number
  /** Markets measured. */
  markets: number
  /** Markets left out: pre-IPO names and any without a weekday reference close. */
  excluded: string[]
  /** Time of the weekend reading, as the Method page words it. */
  sundayTime: string
  /** Per weekend stats, oldest first. */
  perWeekend: { week: string; n: number; hitRate: number | null; meanWeekend: number; meanMonday: number }[]
  /** Regression of Monday's move on the weekend move: Monday = intercept + slope x weekend. */
  slope: number | null
  intercept: number | null
  /** Range when each weekend is left out in turn. */
  leaveOneOut: {
    hitRate: { min: number; max: number } | null
    correlation: { min: number; max: number } | null
    slope: { min: number; max: number } | null
    residualCorrelation: { min: number; max: number } | null
  }
  /**
   * Correlation between the weekend move and what happens after it (Monday move minus weekend move).
   * Near zero means Monday adds nothing the weekend did not already show; positive means Monday
   * extends the weekend move; negative means Monday gives part of it back.
   */
  residualCorrelation: number | null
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
  /** True when the book shown does not reach 10 bps, so `depth10Bps` is what is visible (a floor). */
  depthLowerBound: boolean
  /** True when the $100k order is bigger than the visible book, so `cost100kBps` is a floor (cost to the last level). */
  cost100kLowerBound: boolean
  /** True when the visible book could not fill $10k, so `cost10kBps` is a floor. */
  cost10kLowerBound: boolean
  /** Session of the ticker's reference market at sample time. Null for markets with no reference market. */
  session: Session | null
}

export type Execution = {
  asOf: string
  reads: number
  /** Milliseconds between reads. */
  readGapMs: number
  rows: ExecutionRow[]
  /** The fee basis used for `takerFeeBps`, per venue, in words. */
  feeBasis: { qfex: string; xyz: string }
  /** Share of sampled tickers whose reference market was closed at sample time, fraction 0-1. */
  closedAtSampleShare: number | null
}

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
  /** Null when QFEX does not report it; its public leaderboard stopped sending equity in late 2026. */
  startEquity: number | null
  endEquity: number | null
}

export type Traders = {
  duration: string
  from: string
  to: string
  rows: Trader[]
  /** Sum across the list. */
  totalPnl: number
  /** Null when any row's equity is missing, so a partial sum is never shown as the total. */
  totalEquity: number | null
  profitable: number
  /** `returnPct` is the figure QFEX's own API reports; it is not pnl / start equity. */
  returnPctBasis: string
  /** QFEX's leaderboard lists profitable accounts only. */
  profitableOnly: boolean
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

/** Markets that have traded, by day: how many had traded by that date (including ones since delisted). */
export type ListingDay = { d: string; markets: number }

export type CalendarMeta = {
  /** The economic feed is marked stale by QFEX's API. */
  stale: boolean
  /** When QFEX last synced economic events, ISO. */
  fetchedAt: string | null
  from: string
  to: string
}

/** One day of positioning and order flow, summed over every market. */
export type FlowDay = {
  d: string
  /** Positions held at the day's close: accounts long, accounts short, summed over markets (an account long two markets counts twice). */
  longs: number
  shorts: number
  /** Taker buy and taker sell notional, USD. */
  buy: number
  sell: number
}

/** A value per asset class for one day. A class is missing on a day it has no figure. */
export type ClassValueDay = { d: string; all?: number | null } & Partial<Record<AssetClass, number | null>>

export type Flows = {
  /** First and last UTC day covered. */
  from: string
  to: string
  days: FlowDay[]
  /** Taker buy notional as a share of taker volume, trailing 7 days, fraction 0-1, by class and for all markets. */
  buyShare7d: ClassValueDay[]
  /**
   * Share held by the ten largest markets, fraction 0-1. `vol7d` ranks markets by their volume over the
   * trailing 7 days; `oi` by one-sided open interest at the day's close.
   */
  concentration: { d: string; vol7d: number | null; oi: number | null }[]
  /** Mean daily volume over the trailing 7 days divided by mean one-sided OI over the same days, by class. Null while a class's OI is under $1M. */
  turnover7d: ClassValueDay[]
  /** Per-market OI from the history endpoints, summed, against the exchange's daily series on the latest day, percent. */
  oiCheckPct: number | null
}

/** A dated marker on the time charts. */
export type Milestone = {
  d: string
  /** The first market of this class traded on `d`. */
  class: AssetClass | null
  /** The number of markets that had traded reached this on `d`. */
  markets: number | null
}

/** How far QFEX's last trade sits from QFEX's own index price, by the reference market's session. */
export type Premium = {
  from: string
  to: string
  markets: number
  /** Market-hours left out because the gap was over 10%: bad index prints, not prices. */
  dropped: number
  sessions: {
    session: Session
    /** Market-hours with a trade. */
    hours: number
    /** Median absolute gap, basis points. */
    medianAbsBps: number
    /** 90th percentile of the absolute gap, basis points. */
    p90AbsBps: number
    /** Mean signed gap, basis points: positive when the last trade is above the index. */
    meanBps: number
  }[]
}

/** A run of time in one state, [from, to) in UTC ms. */
export type Span<S> = { from: number; to: number; state: S }

/** QFEX's leverage tiers and position caps for one market. */
export type MarketLimits = {
  /** Isolated margin only, or cross and isolated. */
  margin: 'isolated' | 'cross'
  /** The currency QFEX sets the caps in: US dollars for most markets, the quote currency for some. */
  currency: string
  maxLeverage: number
  /** Largest position at 1x, and at the highest leverage, in `currency`. */
  maxPosition: number
  maxPositionAtMax: number
  /** Largest position at each leverage, lowest leverage first, in `currency`. */
  tiers: { leverage: number; maxPosition: number }[]
}

/**
 * One market's history, rules and calendar, for its own page. Not part of the snapshot: it is built
 * per market on request (`getMarketDetail`). Times are UTC ms. Prices and amounts are in the market's
 * quote currency, because the page converts at the snapshot's rate, as it does its live figures.
 */
export type MarketDetail = {
  ticker: string
  asOf: string
  /** Hourly candles for the last 25 hours, oldest first: the 24-hour range and change. */
  hourly: { t: number; o: number; h: number; l: number; c: number }[]
  /**
   * Funding per UTC day, annualised like `Market.fundingApr`: the mean hourly rate over the hours
   * funding ran that day x funding hours a week x 52.18, percent. Days with no funding hours are left out.
   */
  funding: { t: number; apr: number }[]
  /** Open interest at each UTC day's close, one side, quote currency. */
  oi: { t: number; oi: number }[]
  /** Accounts holding a long and a short position, per UTC day. */
  holders: { t: number; long: number; short: number }[]
  /**
   * QFEX's last trade of each hour against its index at the same hour, basis points, last 30 days.
   * Hours with no trade, and gaps past 1,000 bps (bad index prints), are left out.
   */
  premium: { t: number; bps: number; session: Session | null }[]
  limits: MarketLimits | null
  contract: {
    /** Collateral, e.g. 'USDC'. */
    marginAsset: string | null
    /** Smallest price step and size step, in the quote currency and base units. */
    tickSize: number | null
    lotSize: number | null
    /** Once open interest passes `oiCapFrom` (quote currency), one account may hold at most `oiCapPct` percent of it. */
    oiCapFrom: number | null
    oiCapPct: number | null
  }
  /** Hours a week funding runs (168 when QFEX lists no schedule). */
  fundingHoursPerWeek: number
  /** Funding on or paused, from now for 8 days. Null when QFEX lists no schedule: funding then runs every hour. */
  funding8d: Span<'on' | 'paused'>[] | null
  /** The reference market's session from now for 8 days. Null for a market with none (pre-IPO names). */
  sessions8d: Span<Session>[] | null
  /** The reference market's time zone, e.g. 'America/New_York'. */
  tz: string | null
  /** First UTC day QFEX reports open interest for, ms. */
  listed: number | null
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
  calendarMeta: CalendarMeta | null
  listings: ListingDay[]
  milestones: Milestone[]
  flows: Flows | null
  premium: Premium | null
  /**
   * Sections that this live read could not produce and that were filled from the last committed
   * snapshot instead, by name ('share', 'hours', 'weekend', 'execution', 'funding', 'traders', 'calendar',
   * 'flows', 'premium').
   * Their numbers can be older than `asOf`.
   */
  staleSections: string[]
  /** For each name in `staleSections`, when its numbers were read. Missing in files written before it existed. */
  staleAsOf?: Record<string, string>
}

/* ---------- events ---------- */

/**
 * Something that happened on QFEX or that moves its markets, found by the hourly scan
 * (`src/data/events`) and kept in Vercel Blob for 30 days. The UI reads them with `getEvents()`.
 *
 * - `move`: the last price moved at least the class threshold since the previous scan.
 * - `oi`: open interest changed by a quarter or more, and by at least $250K, since the previous scan.
 * - `funding`: annualised funding crossed ±50% while funding was running.
 * - `listing`, `delisting`: a market became active or was delisted.
 * - `leverage`: the default maximum leverage changed.
 * - `earnings`: a listed company's earnings release time passed.
 * - `release`: a key economic release (US jobs, CPI, PCE, FOMC, central-bank rates) came out.
 * - `record`: a complete UTC day set a new high for QFEX's total volume or open interest.
 */
export type EventKind = 'move' | 'oi' | 'funding' | 'listing' | 'delisting' | 'leverage' | 'earnings' | 'release' | 'record'

export type MarketEvent = {
  /** Stable across scans, so a rerun never adds the same event twice. */
  id: string
  /** When it happened, ISO. For an `allDay` event, the start of its UTC day. */
  t: string
  /** Only the day is known (listings found by backfill, records). */
  allDay?: boolean
  kind: EventKind
  ticker: string | null
  symbol: string | null
  class: AssetClass | null
  /** The market's quote currency, for prices. */
  quote?: string
  /** Session of the reference market at `t` (moves, open interest). */
  session?: Session | null
  /** Percent change: price (move), open interest (oi). */
  change?: number
  /** Minutes the change took. */
  minutes?: number
  /** Price after the move, in the quote currency. */
  price?: number
  /** Dollar figure: open interest after the change (oi), the day's volume or open interest (record). */
  usd?: number
  /** Before and after: funding APR in percent, or maximum leverage. */
  from?: number | null
  to?: number
  /** Release or earnings name as QFEX's calendar gives it. */
  title?: string
  country?: string | null
  record?: 'volume' | 'oi'
}

export type EventFeed = {
  /** When the last scan finished, ISO. */
  updatedAt: string
  /** Newest first, at most 30 days. */
  events: MarketEvent[]
}
