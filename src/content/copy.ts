/**
 * Every visible string in the UI. Keys are stable; edit the values.
 * Style: reference-manual plain. Short sentences, sentence case, no adjectives that sell.
 * `{name}` marks a value the UI fills in.
 */
import type { AssetClass, Session, Venue } from '@/data/types'

export const site = {
  name: 'QFEX Monitor',
  title: 'QFEX Monitor: independent analytics for QFEX',
  titleTemplate: '%s · QFEX Monitor',
  description:
    'Volume, open interest, market share, trading hours, execution cost, and funding on QFEX, a 24/7 perpetual futures exchange for stocks, indices, commodities, and currencies. Independent analytics. Not affiliated with QFEX.',
  tagline: 'Independent analytics',
  disclaimer: 'Independent analytics. Not affiliated with QFEX.',
  notAdvice: 'Data comes from public APIs and may be delayed or incomplete. Not investment advice.',
  sourcesLabel: 'Sources',
  sources: [
    { name: 'QFEX public API', href: 'https://qfex.com' },
    { name: 'DefiLlama', href: 'https://defillama.com' },
    { name: 'Hyperliquid API', href: 'https://hyperliquid.xyz' },
    { name: 'Variational API', href: 'https://variational.io' },
    { name: 'FRED', href: 'https://fred.stlouisfed.org' },
  ],
  methodLink: 'Sources and methods',
  skipToContent: 'Skip to content',
  openMenu: 'Open menu',
  closeMenu: 'Close menu',
  menuTitle: 'Pages',
}

export const nav = {
  groups: [
    { key: 'top', label: null, items: [{ key: 'overview', href: '/', label: 'Overview' }] },
    {
      key: 'exchange',
      label: 'Exchange',
      items: [
        { key: 'markets', href: '/markets', label: 'Markets' },
        { key: 'share', href: '/share', label: 'Market share' },
        { key: 'hours', href: '/hours', label: 'Trading hours' },
        { key: 'execution', href: '/execution', label: 'Execution' },
        { key: 'funding', href: '/funding', label: 'Funding' },
      ],
    },
    {
      key: 'activity',
      label: 'Activity',
      items: [
        { key: 'traders', href: '/traders', label: 'Traders' },
        { key: 'calendar', href: '/calendar', label: 'Calendar' },
      ],
    },
    { key: 'reference', label: 'Reference', items: [{ key: 'method', href: '/method', label: 'Method' }] },
  ],
} as const

export type NavKey = (typeof nav.groups)[number]['items'][number]['key']

export const common = {
  asOf: 'As of',
  updated: 'Updated {ago}',
  range: { label: 'Time range', d7: '7D', d30: '30D', d90: '90D', all: 'All' },
  rangeLong: { d7: 'Last 7 days', d30: 'Last 30 days', d90: 'Last 90 days', all: 'Since launch' },
  unitOf: 'Unit: {unit}',
  unit: { usd: 'US dollars', usdM: 'Unit: $M', pct: 'Unit: %', bps: 'Unit: bps', count: 'Unit: markets', apr: 'Unit: % per year' },
  vs: { d7: 'vs 7 days earlier', d30: 'vs 30 days earlier', prev7: 'vs previous 7 days', prev30: 'vs previous 30 days' },
  delta: { up: 'Up', down: 'Down', flat: 'No change' },
  na: 'Not available',
  other: 'Other',
  total: 'Total',
  source: 'Source',
  viewAll: 'All markets',
  sort: { asc: 'sorted ascending', desc: 'sorted descending', none: 'not sorted', hint: 'Sort by {column}' },
  search: { label: 'Search', clear: 'Clear search' },
  chart: { tableLabel: 'Data table for this chart' },
  loading: 'Loading',
}

export const classes: Record<AssetClass, { label: string; short: string; note: string }> = {
  us: { label: 'US stocks', short: 'US', note: 'Stocks quoted in US dollars.' },
  world: { label: 'World stocks', short: 'World', note: 'Non-USD stocks, converted to US dollars.' },
  commodity: { label: 'Commodities', short: 'Cmdty', note: 'Metals and energy.' },
  index: { label: 'Indices', short: 'Index', note: 'Stock indices and volatility.' },
  fx: { label: 'Currencies', short: 'FX', note: 'Currency pairs.' },
}

export const sessions: Record<Session, { label: string; note: string }> = {
  open: { label: 'Open', note: 'Reference market is in regular hours.' },
  extended: { label: 'Extended', note: 'Pre-market or after-hours on the reference market.' },
  overnight: { label: 'Overnight', note: 'Weekday hours while the reference market is closed.' },
  weekend: { label: 'Weekend', note: 'Saturday or Sunday while the reference market is closed.' },
  holiday: { label: 'Holiday', note: 'Weekday holiday on the reference market.' },
}

export const venues: Record<Venue['key'], { label: string; short: string }> = {
  qfex: { label: 'QFEX', short: 'QFEX' },
  xyz: { label: 'trade.xyz', short: 'trade.xyz' },
  ostium: { label: 'Ostium', short: 'Ostium' },
  lighterRh: { label: 'Lighter (Robinhood perps)', short: 'Lighter RH' },
  variational: { label: 'Variational', short: 'Variational' },
}

export const empty = {
  section: {
    title: 'No data for this section',
    body: 'The source returned no data on the last update. It updates every hour.',
  },
  chart: { title: 'No data for this range', body: 'No values recorded in this range. It updates every hour.' },
  table: { title: 'No matching rows', body: 'Clear the search or choose another filter.', action: 'Clear filters' },
  error: {
    title: 'Could not load this page',
    body: 'Reading the snapshot failed. Try again, or check back after the next hourly update.',
    action: 'Try again',
  },
  notFound: { title: 'Page not found', body: 'This URL does not match a page. Check the address or return to Overview.', action: 'Go to overview' },
}

export const overview = {
  title: 'Overview',
  description: 'Volume, open interest, asset mix, and off-hours activity on QFEX.',
  kpi: {
    vol24h: { label: 'Volume, last 24 hours', note: 'Dollar volume traded across all markets.' },
    vol7d: { label: 'Last 7 days' },
    vol30d: { label: 'Volume, 30 days' },
    oi: { label: 'Open interest', note: 'One-sided in US dollars. Longs equal shorts.' },
    cumulative: { label: 'Volume since launch', note: 'Since {date}' },
    markets: { label: 'Active markets', note: 'Across {n} asset classes' },
    fees: {
      label: 'Fees, 30 days',
      note: 'Low estimate. High: {high}.',
      hint: 'Estimated from published fee tiers because QFEX does not report fee income. Low assumes the lowest fee tier; high assumes the base tier. See Method for the formula.',
    },
    turnover: { label: 'Turnover', note: 'Daily volume ÷ open interest, 30-day average' },
    spark: 'Daily volume, last 30 days',
  },
  volume: {
    title: 'Daily volume',
    lede: 'Dollar volume traded each UTC day.',
    footnote: 'Complete UTC days. Today is excluded until it ends.',
    series: 'Volume',
    stat: { total: 'Total in range', avg: 'Daily average', peak: 'Peak day' },
  },
  oi: {
    title: 'Open interest',
    lede: 'One-sided open interest at UTC day close.',
    series: 'Open interest',
    stat: { now: 'Latest', change: 'Change in range', high: 'High in range' },
  },
  classStack: {
    title: 'Volume by asset class',
    lede: 'Daily dollar volume by asset class.',
    mode: { label: 'Scale', abs: 'Dollars', pct: 'Share' },
  },
  mix: {
    title: 'Asset class mix',
    lede: 'Share of 30-day dollar volume.',
    cols: { class: 'Asset class', share: 'Share', markets: 'markets' },
  },
  topVolume: { title: 'Top markets by volume', lede: 'Highest 24-hour dollar volume.' },
  topOi: { title: 'Top markets by open interest', lede: 'Highest current open interest.' },
  hoursTeaser: {
    title: 'Trading hours',
    lede: 'Share of volume traded outside regular hours.',
    gauge: 'of volume traded off-hours',
    body: 'A stock exchange is open about 6.5 hours a weekday. QFEX trades all 168 hours of the week.',
    link: 'View trading hours',
    window: '{from} to {to}, top {n} markets',
  },
}

export const markets = {
  title: 'Markets',
  description: 'Active QFEX markets: price, volume, open interest, and funding.',
  table: {
    title: 'All markets',
    search: 'Search markets',
    searchPlaceholder: 'Symbol, e.g. NVDA',
    filterLabel: 'Asset class',
    all: 'All',
    count: '{n} of {total} markets',
    leverage: '{n}×',
    cols: {
      market: 'Market',
      price: 'Price',
      change: '24h',
      volume: '24h volume',
      oi: 'Open interest',
      funding: 'Funding',
      leverage: 'Max leverage',
      session: 'Session',
      spark: 'Volume, 30 days',
    },
    hints: {
      funding: 'Current annualized rate. Positive means longs pay shorts.',
      session: 'Current session of the reference market.',
      oi: 'One-sided open interest in US dollars.',
    },
    fundingPaused: 'Paused',
    footnote: 'Non-USD markets are converted at the current exchange rate. Sparklines cover the last 30 complete UTC days.',
  },
  summary: {
    title: 'Active markets',
    markets: 'Markets',
    volume: '24h volume',
    oi: 'Open interest',
    perClass: '24h volume by asset class',
  },
}

export const share = {
  title: 'Market share',
  description: 'QFEX open interest compared with other venues listing non-crypto perpetual futures.',
  kpi: {
    share: { label: 'QFEX share of tracked open interest', note: 'QFEX ÷ tracked venues, non-crypto markets only.', bar: 'Open interest by venue' },
    qfexOi: { label: 'QFEX open interest', spark: 'QFEX open interest, last 30 days' },
    total: { label: 'Tracked open interest', note: '{n} venues', leader: '{venue} holds {share}' },
    rank: { label: 'Rank by open interest', of: 'of {n} venues' },
    gauge: 'of tracked open interest',
  },
  history: {
    title: 'Open interest by venue',
    lede: 'Daily one-sided open interest for venues listing only non-crypto markets.',
    footnote: 'Sources: QFEX API (QFEX) and DefiLlama (others). Venues start on their first reported day; missing days are left blank.',
    scope: { label: 'Venues shown', all: 'All venues', rest: 'Without {venue}' },
  },
  sharePct: {
    title: 'QFEX share over time',
    lede: 'QFEX open interest as a share of the charted venues.',
    series: 'QFEX share',
    stat: { now: 'Latest', high: 'High in range', low: 'Low in range' },
  },
  now: {
    title: 'Current non-crypto open interest',
    lede: 'Includes venues that also list crypto, counting only their non-crypto markets.',
    mixed: 'Also lists crypto',
  },
  overlap: {
    title: 'Shared tickers',
    lede: 'Markets listed on both QFEX and trade.xyz.',
    metric: { label: 'Measure', oi: 'Open interest', vol: '24h volume' },
    footnote: 'Bars share one scale per measure. trade.xyz figures come from the Hyperliquid API.',
    ratio: 'QFEX is {x} of trade.xyz',
    shown: 'Top {n} by QFEX value.',
  },
}

export const hours = {
  title: 'Trading hours',
  description: 'When volume trades on QFEX relative to each reference market’s regular hours.',
  window: 'Measured {from} to {to} across the top {n} markets by 30-day volume.',
  heatmap: {
    title: 'Volume by hour of the week',
    lede: 'Average dollar volume in each hour, New York time.',
    legendLow: 'Lower',
    legendHigh: 'Higher',
    cash: 'US regular hours',
    cashNote: '09:30 to 16:00, Monday to Friday',
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    daysLong: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    cell: '{day} {hour}, New York time',
    perHour: 'average per hour',
    peak: 'Peak hour',
    quiet: 'Lowest hour',
    ratio: 'Peak ÷ lowest',
    footnote: 'Each cell averages that hour across all weeks in the measured window.',
  },
  closed: {
    title: 'Off-hours share',
    lede: 'Share of volume outside each reference market’s regular hours.',
    gauge: 'off-hours',
    volume: 'Off-hours volume',
    of: 'of {total} measured',
    note: 'Includes extended hours, overnight, weekends, and holidays.',
  },
  sessions: {
    title: 'Volume by session',
    lede: 'Volume by reference market session at trade time.',
  },
  byClass: {
    title: 'Off-hours share by asset class',
    lede: 'Share of volume in each asset class traded outside regular hours.',
  },
  daily: {
    title: 'Daily volume: open vs closed',
    lede: 'Daily dollar volume during regular hours vs off-hours.',
    series: { open: 'Regular hours', closed: 'Off-hours' },
  },
  weekend: {
    title: 'Weekend price vs Monday open',
    lede: 'Each point is one market over one weekend, measured from Friday’s close.',
    x: 'QFEX move (Sunday 18:00 ET)',
    y: 'Monday move (10:00 ET)',
    line: 'Weekend equals Monday',
    stat: {
      hit: { label: 'Direction matched', note: 'Weekend and Monday moved in the same direction. Excludes moves under 0.1%.' },
      corr: { label: 'Correlation', note: 'Pearson correlation between weekend and Monday moves.' },
      err: { label: 'Median gap', note: 'Median absolute difference between the two moves, in percentage points.' },
      n: { label: 'Market-weekends', note: 'Count of market and weekend pairs measured.' },
    },
    tooltip: { weekend: 'Weekend', monday: 'Monday', week: 'weekend of {date}' },
    aria: 'Scatter plot of weekend move against Monday move, {n} points.',
    points: '{n} pts',
    beyond: { one: '{n} move beyond ±{limit}% is pinned to the edge', many: '{n} moves beyond ±{limit}% are pinned to the edge' },
    footnote: 'Points on the dashed line mean the Sunday QFEX move matched the Monday move.',
  },
}

export const execution = {
  title: 'Execution',
  description: 'Spread, order-book slippage, taker fees, and depth on QFEX compared with trade.xyz.',
  note: {
    title: 'Point-in-time snapshot',
    body: 'Order books were sampled {reads} times, ending {asOf}. Spreads and depth vary by time and session; treat these as a snapshot, not an average.',
  },
  basis: {
    label: 'Cost basis',
    book: 'Order book only',
    fee: 'With taker fee',
    bookNote: 'Order-book slippage from mid price for one market buy. Excludes fees, which depend on trader tier.',
    feeNote:
      'Adds estimated taker fees per market: QFEX {qfex}, trade.xyz {xyz}. QFEX’s upper end is the base tier; volume tiers and depositor rates are lower.',
    range: '{low} to {high} bps',
    single: '{value} bps',
  },
  kpi: {
    spread: { label: 'Median spread', note: 'Best bid to best ask across shared tickers. Unchanged by basis.' },
    cost10k: { label: 'Median cost, $10k order', book: 'Slippage from the mid price, excluding fees.', fee: 'Slippage from the mid price plus estimated taker fee.' },
    cost100k: { label: 'Median cost, $100k order', book: 'Slippage from the mid price, excluding fees.', fee: 'Slippage from the mid price plus estimated taker fee.' },
    wins: {
      label: 'Cheaper on QFEX',
      note: 'Shared tickers cheaper on QFEX under the selected basis. Counts only tickers where both order books can fill the order.',
      of: 'of {n} at $10k',
      large: '{wins} of {n} at $100k',
    },
  },
  metric: {
    label: 'Measure',
    spread: 'Spread',
    cost10k: 'Cost, $10k',
    cost100k: 'Cost, $100k',
  },
  venueNote: '{venue}: {value}',
  dots: {
    title: 'Cost by ticker',
    lede: 'Execution cost in basis points. Lower is cheaper.',
    off: 'Hollow dots sit beyond the scale; exact values are shown on the right.',
    footnote: {
      spread: 'Spread is the difference between the best bid and best ask.',
      book: 'Order-book cost is average fill price vs mid price for one market buy, excluding fees.',
      fee: 'Total cost is order-book slippage from mid price plus estimated taker fee for one market buy.',
    },
  },
  depth: {
    title: 'Order-book depth',
    lede: 'Dollars resting within 10 bps of mid price, both sides combined.',
  },
  table: {
    title: 'All tickers',
    cols: {
      symbol: 'Ticker',
      venue: 'Venue',
      spread: 'Spread',
      book10k: 'Book cost, $10k',
      book100k: 'Book cost, $100k',
      fee: 'Taker fee',
      total10k: 'With fee, $10k',
      total100k: 'With fee, $100k',
      depth: 'Depth ±10 bps',
    },
    hints: {
      book: 'Order-book slippage from the mid price, excluding fees.',
      fee: 'Applied taker fee. QFEX uses the base tier or depositor rate; trade.xyz is an estimate.',
      total: 'Order-book cost plus taker fee.',
    },
  },
}

export const funding = {
  title: 'Funding',
  description: 'Annualized rates longs pay shorts to hold a position.',
  kpi: {
    avg: { label: 'Average funding', note: 'Weighted by open interest.' },
    tbill: { label: '3-month T-bill', note: 'US Treasury yield, for comparison.' },
    spread: {
      label: 'Funding minus T-bill',
      note: 'Amount longs pay above the T-bill yield.',
      noteBelow: 'Amount longs pay below the T-bill yield.',
    },
    positive: { label: 'Markets where longs pay', of: 'of {n} with funding' },
  },
  bullet: {
    title: 'Funding vs risk-free rate',
    lede: 'Long perpetual futures pay funding instead of share financing costs, compared here with the T-bill yield.',
    funding: 'Average funding',
    tbill: 'T-bill',
    median: 'Median market',
    range: 'Middle half of markets',
    aria: 'Average funding {avg}, T-bill {tbill}, median market {median}.',
    zero: '0%',
    byClass: 'Average funding by asset class, weighted by open interest',
  },
  hist: {
    title: 'Distribution of funding rates',
    lede: 'Number of markets in each band of annualized funding.',
    series: { longs: 'Longs pay', shorts: 'Shorts pay' },
    tip: '{label} per year',
    unit: 'markets',
    axis: 'Annualized funding, by band',
    band: { below: 'Under {to}', between: '{from} to {to}', above: 'Over {from}' },
    footnote: 'Negative funding means shorts pay longs.',
  },
  highest: { title: 'Highest funding', lede: 'Markets where longs pay the highest annualized rate.' },
  lowest: { title: 'Lowest funding', lede: 'Markets where longs pay the least, or receive funding.' },
  cols: { market: 'Market', funding: 'Funding', oi: 'Open interest', daily: 'Per day' },
  points: '{n} pts',
  perDay: '{value} per day',
  paused: 'Funding is paused on {n} markets; they are excluded.',
}

export const traders = {
  title: 'Traders',
  description: 'Public 30-day QFEX leaderboard: profit and loss, return, and equity.',
  window: 'Leaderboard for {from} to {to}.',
  kpi: {
    pnl: { label: 'Combined profit and loss', note: 'Sum across the {n} ranked accounts.' },
    profitable: { label: 'Profitable accounts', of: 'of {n}' },
    equity: { label: 'Combined equity', note: 'At end of period.' },
    top: { label: 'Top account', note: 'Largest profit in the period.' },
  },
  dist: {
    title: 'Profit and loss by rank',
    lede: 'Each bar shows one ranked account.',
    footnote: 'The public leaderboard includes top-ranked accounts only, so losses are under-represented.',
    series: { profit: 'Profit', loss: 'Loss' },
    tip: 'Rank {rank}',
    outlier: 'Rank {rank} earned {pnl} and is omitted from the chart so other accounts remain readable.',
  },
  conc: {
    title: 'Profit concentration',
    lede: 'Share of combined profit earned by the top-ranked accounts.',
    top1: 'Top account',
    top5: 'Top 5',
    top10: 'Top 10',
    next4: 'Ranks 2 to 5',
    next5: 'Ranks 6 to 10',
    rest: 'Remaining ranks',
    median: 'Median account',
    last: 'Rank {rank}',
    footnote: 'Profitable accounts only; accounts with losses are excluded from the total.',
  },
  table: {
    title: 'Leaderboard',
    search: 'Search traders',
    searchPlaceholder: 'Username',
    count: '{n} of {total} accounts',
    anonymous: 'Anonymous',
    cols: { rank: 'Rank', name: 'Trader', pnl: 'Profit and loss', ret: 'Return', equity: 'Equity', start: 'Start equity' },
    hints: { ret: 'Profit and loss ÷ starting equity.' },
  },
}

export const calendar = {
  title: 'Calendar',
  description: 'Upcoming earnings for active QFEX markets and high-impact economic releases.',
  kind: { earnings: 'Earnings', economic: 'Economic' },
  filter: { label: 'Show', all: 'All', earnings: 'Earnings', economic: 'Economic' },
  today: 'Today',
  tomorrow: 'Tomorrow',
  inDays: 'In {n} days',
  timeUnknown: 'Time not set',
  volume: '24h volume',
  oi: 'Open interest',
  events: '{n} events',
  event: '1 event',
  kpi: {
    next: { label: 'Next event' },
    earnings: { label: 'Upcoming earnings', note: 'For active QFEX markets.' },
    economic: { label: 'Economic releases' },
    oiAtRisk: { label: 'Open interest in reporting markets', note: 'Markets with earnings in the next 14 days.' },
  },
  footnote: 'All times are UTC. Earnings dates can change; verify with the company’s official announcement.',
  list: 'Next 14 days',
  listLede: 'Earnings entries include current 24h volume and open interest on QFEX.',
  empty: { title: 'No scheduled events', body: 'No earnings or economic releases in the next 14 days. It updates every hour.' },
}

export const session = {
  nowLabel: 'Reference market session',
}
