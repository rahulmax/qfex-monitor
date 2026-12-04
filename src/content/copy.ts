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
    'Volume, open interest, off-hours trading, and a comparison with other venues for QFEX, a 24/7 perpetual futures exchange for stocks, indices, commodities, and currencies. Independent analytics. Not affiliated with QFEX.',
  tagline: 'Independent analytics',
  disclaimer: 'Independent analytics. Not affiliated with QFEX.',
  notAdvice: 'Data comes from public APIs and may be delayed or incomplete. Not investment advice.',
  sourcesLabel: 'Sources',
  sources: [
    { name: 'QFEX public API', href: 'https://qfex.com' },
    { name: 'DefiLlama', href: 'https://defillama.com' },
    { name: 'Hyperliquid API', href: 'https://hyperliquid.xyz' },
    { name: 'Variational API', href: 'https://variational.io' },
    { name: 'Lighter API', href: 'https://lighter.xyz' },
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
    {
      key: 'top',
      label: null,
      items: [
        { key: 'overview', href: '/', label: 'Overview' },
        { key: 'hours', href: '/hours', label: 'Around the clock' },
        { key: 'compare', href: '/compare', label: 'Compare' },
        { key: 'markets', href: '/markets', label: 'Markets' },
        { key: 'leaderboard', href: '/leaderboard', label: 'Leaderboard' },
      ],
    },
    { key: 'reference', label: 'Reference', items: [{ key: 'method', href: '/method', label: 'Method' }] },
  ],
} as const

export type NavKey = (typeof nav.groups)[number]['items'][number]['key']

export const common = {
  asOf: 'As of',
  updated: 'Updated {ago}',
  range: { label: 'Time range', d7: '7D', d30: '30D', d90: '90D', all: 'All', group: 'Over time' },
  rangeLong: { d7: 'Last 7 days', d30: 'Last 30 days', d90: 'Last 90 days', all: 'Since launch' },
  unitOf: 'Unit: {unit}',
  unit: { usd: 'US dollars', usdM: 'Unit: $M', pct: 'Unit: %', bps: 'Unit: bps', count: 'Unit: markets', apr: 'Unit: % per year' },
  vs: { d7: 'vs 7 days earlier', d30: 'vs 30 days earlier', prev7: 'vs previous 7 days', prev30: 'vs previous 30 days' },
  atLeast: '≥ {value}',
  tinyShare: '<0.1%',
  table: { show: 'Show table', hide: 'Hide table' },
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
  lighterRh: { label: 'Lighter (non-crypto markets)', short: 'Lighter' },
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
    vol30d: { label: 'Volume, 30 days', note: '{value} in the last 24 hours.' },
    oi: {
      label: 'Open interest',
      hint: 'Live, one-sided, in US dollars. The change compares day-end closes from the daily series: {latest} on {day} against {before} 30 days earlier.',
      close: 'Change in day-end close: {value} on {day}.',
    },
    cumulative: { label: 'Volume since launch', note: 'Since {date}.' },
    fees: {
      label: 'Estimated fees, 30 days',
      low: '{value}+',
      hint: 'QFEX does not report fee income. This is the low estimate: every trade at the lowest fee tier. At the base tier it would be {high}. See Method for the formula.',
    },
  },
  offHours: {
    label: 'Volume traded off-hours',
    body: 'Traded while the reference market was closed: extended hours, overnight, weekends, and holidays.',
    window: '{from} to {to}, top {n} markets.',
    bar: 'Volume by session',
    link: 'Around the clock',
  },
  volume: {
    title: 'Daily volume',
    lede: 'Dollar volume traded each UTC day.',
    footnote: 'Complete UTC days. Today is excluded until it ends. Volume drops at weekends, so read the trend from the 7-day average.',
    series: 'Volume',
    avg: '7-day average',
    stat: { total: 'Total in range', avg: 'Daily average', peak: 'Peak day' },
  },
  oi: {
    title: 'Open interest',
    lede: 'One-sided open interest at UTC day close.',
    series: 'Open interest',
    stat: { now: 'Latest close', high: 'High in range' },
  },
  classStack: {
    title: 'Volume by asset class',
    lede: 'Daily dollar volume by asset class.',
    mode: { label: 'Scale', abs: 'Dollars', pct: 'Share' },
  },
  mix: {
    title: 'Asset class mix',
    lede: 'Share of dollar volume in the range.',
    markets: '{n} markets',
    footnote: '{n} active markets. {small} of them hold under $1M of open interest.',
  },
  top: {
    title: 'Top markets',
    lede: { volume: 'The busiest by 24-hour dollar volume.', oi: 'The largest by open interest.' },
    by: { label: 'Rank by', volume: 'Volume', oi: 'Open interest' },
    link: 'All markets',
  },
}

export const markets = {
  title: 'Markets',
  description: 'Every active QFEX market: volume, open interest, price, funding, and upcoming earnings.',
  view: { label: 'View', table: 'All markets', funding: 'Funding', earnings: 'Earnings' },
  table: {
    title: 'All markets',
    search: 'Search markets',
    searchPlaceholder: 'Symbol, e.g. NVDA',
    filterLabel: 'Asset class',
    all: 'All',
    count: '{n} of {total} markets',
    cols: {
      market: 'Market',
      price: 'Price',
      change: '24h',
      volume: '24h volume',
      volChange: '7-day volume',
      oi: 'Open interest',
      oiShare: 'OI share',
      funding: 'Funding',
      session: 'Session',
      spark: 'Volume, 30 days',
    },
    hints: {
      funding: 'Current annualized rate. Positive means longs pay shorts.',
      session: 'Current session of the reference market.',
      oi: 'One-sided open interest in US dollars.',
      oiShare: 'This market’s share of all open interest on QFEX.',
      volChange: 'Volume of the last 7 complete days against the 7 before.',
      price: 'In US dollars. Non-USD markets are converted at the current exchange rate.',
    },
    fundingPaused: 'Paused',
    local: '{value} {quote}',
    footnote: 'Prices, volume, and open interest are in US dollars. Sparklines cover the last 30 complete UTC days.',
  },
  summary: {
    title: 'Active markets',
    markets: 'Markets',
    volume: '24h volume',
    oi: 'Open interest',
    perClass: '24h volume by asset class',
    top10: 'Top 10 share of open interest',
    small: 'Markets under $1M open interest',
    of: 'of {n}',
  },
  earnings: {
    title: 'Upcoming earnings',
    lede: 'Companies with an active QFEX market that report in the next 14 days.',
    cols: { date: 'Date', time: 'Time, UTC', market: 'Market', when: 'Session', volume: '24h volume', oi: 'Open interest' },
    footnote: 'Earnings dates can change; verify with the company’s official announcement.',
    empty: { title: 'No earnings scheduled', body: 'No company with an active market reports in the next 14 days. It updates every hour.' },
  },
}

export const compare = {
  title: 'Compare',
  description: 'QFEX next to the other venues that list non-crypto perpetual futures: share, growth, and execution cost.',
  section: {
    venues: 'Venues',
    execution: 'Execution',
  },
}

export const share = {
  score: {
    title: 'QFEX next to trade.xyz',
    ahead: 'Ahead',
    rows: {
      oiGrowth: 'Open interest growth, 30 days',
      volGrowth: 'Volume growth, 30 days',
      vol30: 'Volume, 30 days',
      oi: 'Open interest',
      spread: 'Median spread',
      cost: 'Median cost, $10k order',
      offHours: 'Off-hours share, shared tickers',
      listed: 'Listed markets',
    },
    hints: { cost: 'Order book only, before fees.' },
  },
  kpi: {
    share: {
      label: 'QFEX share of tracked open interest',
      note: 'Live, across {n} venues. Non-crypto markets only.',
      bar: 'Open interest by venue',
    },
    volShare: {
      label: 'QFEX volume next to trade.xyz, 30 days',
      hint: 'QFEX volume ÷ (QFEX + trade.xyz volume). trade.xyz volume covers all {n} of its markets.',
      prev: 'Previous 30 days: {value}',
      week: 'Last 7 days: {value}',
    },
    qfexOi: { label: 'QFEX open interest', spark: 'QFEX open interest, last 30 days' },
    rank: { label: 'Rank by open interest', of: 'of {n} venues' },
  },
  sharePct: {
    title: 'QFEX share over time',
    lede: { oi: 'QFEX open interest as a share of QFEX, trade.xyz, and Ostium.', vol: 'QFEX volume as a share of QFEX plus trade.xyz, over the trailing 7 days.' },
    measure: { label: 'Measure', oi: 'Open interest', vol: 'Volume' },
    series: 'QFEX share',
    stat: { now: 'Latest', high: 'High in range', low: 'Low in range', avg: 'Average in range' },
    differs: 'Above: {live}, live, across {n} venues. Here: {history} on {date}, across the {m} with daily history.',
  },
  lines: {
    oi: { title: 'Open interest by venue', lede: 'Daily one-sided open interest.' },
    vol: { title: 'Volume: QFEX and trade.xyz', lede: '7-day average of daily dollar volume.' },
    scale: { label: 'Scale', index: 'Indexed', usd: 'Dollars' },
    index: 'Each line starts at 100',
    footnote: {
      oi: 'Lighter and Variational have no daily history that can be split, so they are left out.',
      vol: 'trade.xyz volume is base volume × close from Hyperliquid daily candles.',
    },
  },
  venues: {
    title: 'Venues now',
    lede: 'Non-crypto markets only. Venues that also list crypto are counted for their non-crypto markets.',
    cols: { venue: 'Venue', oi: 'Open interest', share: 'Share', change: '30 days', vol: '24h volume', vs: 'QFEX ÷ venue' },
    hints: {
      change: 'Change in open interest over 30 days, for venues with daily history.',
      vs: 'QFEX open interest divided by the venue’s.',
    },
    mixed: 'Also lists crypto',
    footnote: 'Classified by the underlying asset: tokenized gold and crypto-linked stocks count as non-crypto.',
  },
  overlap: {
    title: 'Shared tickers',
    lede: 'Markets listed on both QFEX and trade.xyz, by QFEX share of the two.',
    metric: { label: 'Measure', oi: 'Open interest', vol: '24h volume' },
    cols: { share: 'QFEX share' },
    footnote: 'QFEX share is QFEX ÷ (QFEX + trade.xyz). trade.xyz figures come from the Hyperliquid API.',
    row: '{symbol}: QFEX {a}, trade.xyz {b}, QFEX share {share}',
  },
}

export const hours = {
  title: 'Around the clock',
  description: 'When volume trades on QFEX, measured against each reference market’s regular hours.',
  window: 'Measured {from} to {to} across the top {n} markets by 30-day volume.',
  excluded: 'Left out: {list}, which have no reference market.',
  closed: {
    title: 'Off-hours share',
    lede: 'Share of volume outside each reference market’s regular hours.',
    gauge: 'off-hours',
    volume: 'Off-hours volume',
    of: 'of {total} measured',
  },
  vs: {
    title: 'Same tickers on trade.xyz',
    lede: 'Off-hours share on the {n} tickers both venues list. Same window, same session rules.',
  },
  trend: {
    title: 'Off-hours share over time',
    lede: { shared: 'Trailing 7 days, on the {n} tickers both venues list.', all: 'Trailing 7 days, across the {n} measured markets.' },
    scope: { label: 'Markets', shared: 'Shared tickers', all: 'All measured' },
    stat: { latest: 'Latest', high: 'High', low: 'Low' },
    footnote: 'Each point is off-hours volume over the last 7 days ÷ all volume over the same days. A single weekend day is 100% off-hours, so one day alone says little.',
  },
  sessions: {
    title: 'Volume by session',
    lede: 'Volume by reference market session at trade time.',
    byClass: 'Off-hours share by asset class',
  },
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
  weekend: {
    title: 'Weekend price vs Monday open',
    lede: 'Did the weekend price point the right way? Each point is one market over one weekend, measured from Friday’s close.',
    x: 'QFEX move (Sunday 18:00 ET)',
    y: 'Monday move (10:00 ET)',
    line: 'Weekend equals Monday',
    stat: {
      hit: { label: 'Direction matched', note: 'Weekend and Monday moved the same way. Excludes moves under 0.1%. 50% is a coin flip. The range is the figure with each weekend left out in turn.' },
      corr: { label: 'Correlation', note: 'Pearson correlation between weekend and Monday moves. The range is the figure with each weekend left out in turn.' },
      slope: { label: 'Slope', note: 'Monday’s move for each point of weekend move, from a straight-line fit. At 1.0 the weekend price was right on average.' },
      err: { label: 'Median gap', note: 'Median absolute difference between the two moves, in percentage points.' },
      n: { label: 'Market-weekends', note: '{markets} markets over {weekends} weekends.' },
      range: 'Range {low} to {high}',
    },
    tooltip: { weekend: 'Weekend', monday: 'Monday', week: 'weekend of {date}' },
    aria: 'Scatter plot of weekend move against Monday move, {n} points.',
    points: '{n} pts',
    beyond: { one: '{n} move beyond ±{limit}% is pinned to the edge', many: '{n} moves beyond ±{limit}% are pinned to the edge' },
    footnote: 'Points on the dashed line mean the Sunday QFEX move matched the Monday move. {n} weekends is a small sample.',
  },
  byWeekend: {
    title: 'Direction matched, by weekend',
    lede: 'Share of markets whose weekend move pointed the same way as Monday’s.',
    series: 'Direction matched',
    tip: 'Weekend of {date}',
    markets: 'Markets',
    stat: { best: 'Best weekend', worst: 'Worst weekend', above: 'Weekends above 50%', of: 'of {n}' },
    footnote: 'The spread between weekends is wide, so the overall figure depends on which weekends are in the sample.',
  },
}

export const execution = {
  sample: 'Order books were read {reads} times, {gap} apart, ending {asOf}. {closed} of the tickers were read while their reference market was closed. One moment, not an average.',
  gap: { one: '1 second', many: '{n} seconds' },
  basis: {
    label: 'Cost basis',
    book: 'Order book only',
    fee: 'With taker fee',
    bookNote: 'Order-book slippage from mid price for one market buy. Fees are left out.',
    feeNote: 'Adds each venue’s base-tier taker fee, with no discounts. The rates are on the Method page.',
  },
  kpi: {
    spread: { label: 'Median spread', note: 'Best bid to best ask across shared tickers. Unchanged by basis.' },
    cost10k: { label: 'Median cost, $10k order', book: 'Slippage from the mid price, excluding fees.', fee: 'Slippage from the mid price plus the taker fee.' },
    cost100k: { label: 'Median cost, $100k order', book: 'Slippage from the mid price, excluding fees.', fee: 'Slippage from the mid price plus the taker fee.' },
    wins: {
      label: 'Cheaper on QFEX',
      note: 'Shared tickers cheaper on QFEX under the selected basis. Counts only tickers where both order books can fill the order.',
      of: 'of {n} at $10k',
      large: '{wins} of {n} at $100k',
    },
    context: '{n} tickers, {asOf}',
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
    off: 'A hollow dot is off the scale; its value is on the right.',
    bound: '≥ means at least: the book ran out before the order filled.',
  },
  depth: {
    title: 'Order-book depth',
    lede: 'Dollars resting within 10 bps of mid price, both sides combined.',
    shown: 'Top {n} of {total} by QFEX depth.',
    bound: '≥ means at least: the read stopped short of 10 bps.',
  },
  table: {
    title: 'All readings',
    lede: '{n} tickers on both venues.',
    cols: {
      symbol: 'Ticker',
      venue: 'Venue',
      session: 'Session',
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
      fee: 'Base-tier taker fee, with no volume discount.',
      total: 'Order-book cost plus taker fee.',
      session: 'Session of the reference market when the book was read.',
    },
  },
}

export const funding = {
  kpi: {
    median: { label: 'Median funding', note: 'Half of markets pay more, half less. Annualized.' },
    avg: { label: 'Average funding', note: 'Weighted by open interest, so a few large markets move it.' },
    tbill: { label: '3-month T-bill', note: 'US Treasury yield, for comparison.' },
    positive: { label: 'Markets where longs pay', of: 'of {n} with funding' },
  },
  bullet: {
    title: 'Funding next to the risk-free rate',
    lede: 'A long position pays funding in place of share financing. The T-bill yield is the yardstick.',
    funding: 'Average funding',
    tbill: 'T-bill',
    median: 'Median market',
    range: 'Middle half of markets',
    to: '{low} to {high}',
    aria: 'Average funding {avg}, T-bill {tbill}, median market {median}.',
    byClass: 'Average by asset class, weighted by open interest',
  },
  hist: {
    title: 'Distribution',
    lede: 'Markets in each band of annualized funding.',
    series: { shorts: 'Shorts pay', zero: 'Zero', longs: 'Longs pay' },
    axis: 'Annualized funding, by band',
    band: { below: 'Under {to}', between: '{from} to {to}', above: 'Over {from}', zero: 'Exactly {at}', fromZero: 'Above {from}, up to {to}' },
    paused: 'Funding is paused on {n} markets; they are counted at their last running rate.',
  },
  highest: { title: 'Highest funding', lede: 'Longs pay the most. Open interest over {min}.' },
  lowest: { title: 'Lowest funding', lede: 'Longs pay the least, or are paid. Open interest over {min}.' },
  cols: { market: 'Market', funding: 'Funding', oi: 'Open interest' },
}

export const traders = {
  title: 'Leaderboard',
  description: 'QFEX’s public 30-day leaderboard: profit and loss, return, and equity.',
  window: 'Leaderboard for {from} to {to}.',
  profitableOnly: 'The public leaderboard lists profitable accounts only. It says nothing about accounts that lost money.',
  kpi: {
    pnl: { label: 'Combined profit', note: 'Sum across the {n} listed accounts.' },
  },
  dist: {
    title: 'Profit and loss by rank',
    lede: 'Each bar shows one ranked account.',
    series: { profit: 'Profit', loss: 'Loss' },
    tip: 'Rank {rank}',
    outlier: 'Rank {rank} earned {pnl} and is omitted from the chart so other accounts remain readable.',
    stat: { top: 'Top account', median: 'Median account', last: 'Rank {rank}', equity: 'Combined equity', equityNote: 'At end of period.' },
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
  },
  table: {
    title: 'All accounts',
    search: 'Search traders',
    searchPlaceholder: 'Username',
    count: '{n} of {total} accounts',
    anonymous: 'Anonymous',
    cols: { rank: 'Rank', name: 'Trader', pnl: 'Profit and loss', ret: 'Return', equity: 'Equity', start: 'Start equity' },
    hints: { ret: 'The return QFEX reports for the period.' },
  },
}

export const calendar = {
  title: 'This week',
  lede: 'Earnings on listed markets and the main economic releases, next 7 days. Times are UTC.',
  kind: { earnings: 'Earnings', economic: 'Economic releases' },
  today: 'Today',
  tomorrow: 'Tomorrow',
  timeUnknown: 'Time not set',
  volume: '24h volume',
  oi: 'Open interest',
  past: 'Past',
  next: 'Next',
  link: 'All upcoming earnings',
  stale: 'QFEX last synced economic releases on {date}; times may have changed.',
  empty: { earnings: 'No earnings in the next 7 days.', economic: 'No releases in the next 7 days.' },
}

export const session = {
  nowLabel: 'Reference market session',
  none: 'No reference market',
}
