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
    'Volume, open interest, off-hours trading, and venue comparison for QFEX, a perpetual futures exchange for stocks, indices, commodities, and FX. Independent analytics. Not affiliated with QFEX.',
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
  methodLink: 'View method',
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
        { key: 'hours', href: '/hours', label: 'Trading hours' },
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
  unit: { usd: 'US dollars', usdM: 'Unit: $M', pct: 'Unit: %', bps: 'Unit: bps', count: 'Unit: markets', apr: 'Unit: % APR' },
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

/**
 * A page's title and description, repeated for link previews. Next takes the preview tags from the
 * root layout unless a page sets its own, so without this a link to any page previews as the home page.
 * A page that sets its own also drops the layout's preview image, so the image is named again here.
 */
export const pageMeta = (title: string, description: string) => {
  const full = site.titleTemplate.replace('%s', title)
  const images = [{ url: '/opengraph-image.png', width: 1200, height: 630, alt: site.title }]
  return {
    title,
    description,
    openGraph: { title: full, description, siteName: site.name, type: 'website' as const, images },
    twitter: { card: 'summary_large_image' as const, title: full, description, images },
  }
}

export const empty = {
  section: {
    title: 'No data for this section',
    body: 'The source returned no data on the last update. This section is checked again every hour.',
  },
  chart: { title: 'No data for this range', body: 'No values were recorded in this range. Try a wider range.' },
  table: { title: 'No matching rows', body: 'Clear the search or choose another filter.', action: 'Clear filters' },
  error: {
    title: 'Could not load this page',
    body: 'The data snapshot failed to load; try again now or after the next hourly update.',
    action: 'Try again',
  },
  notFound: { title: 'Page not found', body: 'This URL does not match a page; check the address or return to Overview.', action: 'Go to overview' },
}

export const overview = {
  title: 'Overview',
  description: 'Volume, open interest, asset mix, and off-hours activity on QFEX.',
  kpi: {
    vol30d: { label: 'Volume, 30 days', note: '{value} in the last 24 hours.' },
    oi: {
      label: 'Open interest',
      hint: 'Live, one-sided open interest in US dollars. The change compares daily closes: {latest} on {day} vs {before} 30 days earlier.',
      close: 'Day-end close: {value} on {day}.',
    },
    cumulative: { label: 'Volume since launch', note: 'Since {date}.' },
    fees: {
      label: 'Estimated fees, 30 days',
      low: '{value}+',
      hint: 'QFEX does not report fee income. This is the low estimate: every trade at the lowest fee tier. At the base tier it would be {high}. See Method for the formula.',
    },
  },
  offHours: {
    label: 'Off-hours volume share',
    body: 'Share of volume traded while the reference market is closed: extended hours, overnight, weekends, and holidays.',
    window: '{from} to {to}, top {n} markets.',
    bar: 'Volume by session',
    link: 'Trading hours',
  },
  volume: {
    title: 'Daily volume',
    lede: 'US dollar volume traded each UTC day.',
    footnote: 'Excludes the current partial UTC day; volume typically drops on weekends, which the 7-day average smooths.',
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
    lede: 'Share of US dollar volume in the selected range.',
    markets: '{n} markets',
    footnote: 'Includes {n} active markets, {small} of which hold under $1M in open interest.',
  },
  top: {
    title: 'Top markets',
    lede: { volume: 'Ranked by 24-hour US dollar volume.', oi: 'Ranked by open interest.' },
    by: { label: 'Rank by', volume: 'Volume', oi: 'Open interest' },
    link: 'All markets',
  },
}

export const markets = {
  title: 'Markets',
  description: 'Active QFEX markets: volume, open interest, price, funding rate, and upcoming earnings.',
  view: { label: 'View', table: 'All markets', funding: 'Funding', earnings: 'Earnings' },
  table: {
    title: 'All markets',
    search: 'Search markets',
    searchPlaceholder: 'Symbol, e.g. NVDA',
    filterLabel: 'Asset class',
    all: 'All',
    count: '{n} of {total} markets',
    big: 'OI over $1M',
    more: 'Show all {n}',
    less: 'Show top {n}',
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
      funding: 'Current annualized funding rate. Positive values mean longs pay shorts.',
      session: 'Current session of the reference market.',
      oi: 'One-sided open interest in US dollars.',
      oiShare: 'Share of total QFEX open interest.',
      volChange: 'Volume over the last 7 complete UTC days vs previous 7 days.',
      price: 'In US dollars. Non-USD markets are converted at the current exchange rate.',
    },
    fundingPaused: 'Paused',
    local: '{value} {quote}',
    footnote: 'Prices, volume, and open interest are in US dollars; sparklines show the last 30 complete UTC days.',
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
    lede: 'Companies with an active QFEX market reporting in the next 14 days.',
    cols: { date: 'Date', time: 'Time, UTC', market: 'Market', when: 'Session', volume: '24h volume', oi: 'Open interest' },
    footnote: 'Earnings dates can change; verify with the company’s official announcement.',
    empty: { title: 'No earnings scheduled', body: 'No company with an active market reports in the next 14 days.' },
  },
}

export const compare = {
  title: 'Compare',
  description: 'QFEX compared with other non-crypto perpetual futures venues: market share, growth, and execution cost.',
  section: {
    venues: 'Venues',
    execution: 'Execution',
  },
}

export const share = {
  score: {
    title: 'QFEX vs trade.xyz',
    ahead: 'Ahead',
    rows: {
      oiGrowth: 'Open interest growth, 30 days',
      volGrowth: 'Volume growth, 30 days',
      vol30: 'Volume, 30 days',
      oi: 'Open interest',
      spread: 'Median spread',
      cost: 'Median cost, $10k order',
      offHours: 'Off-hours share, {n} shared tickers',
      listed: 'Listed markets',
    },
    hints: { cost: 'Order-book slippage only, excluding fees.' },
  },
  kpi: {
    share: {
      label: 'QFEX share of tracked open interest',
      note: 'Live, across {n} venues. Non-crypto markets only.',
      bar: 'Open interest by venue',
    },
    volShare: {
      label: 'QFEX share of combined volume, 30 days',
      hint: 'QFEX volume ÷ (QFEX + trade.xyz volume). trade.xyz volume covers all {n} of its markets.',
      prev: 'Previous 30 days: {value}',
      week: 'Last 7 days: {value}',
    },
    qfexOi: { label: 'QFEX open interest', spark: 'QFEX open interest, last 30 days' },
    rank: { label: 'Rank by open interest', of: 'of {n} venues' },
  },
  sharePct: {
    title: 'QFEX share over time',
    lede: { oi: 'Open interest: QFEX ÷ ({venues}).', vol: 'Volume, trailing 7 days: QFEX ÷ ({venues}).' },
    total: { oi: 'Total', vol: 'Total, 7 days' },
    split: { oi: 'Split on {date}', vol: 'Split over the 7 days to {date}' },
    window: '7 days to {date}',
    measure: { label: 'Measure', oi: 'Open interest', vol: 'Volume' },
    series: 'QFEX share',
    stat: { now: 'Latest', high: 'High in range', low: 'Low in range', avg: 'Average in range' },
    differs: 'Headline shows {live} live across {n} venues; chart shows {history} on {date} across the {m} venues with daily history.',
  },
  lines: {
    oi: { title: 'Open interest by venue', lede: 'Daily one-sided open interest.' },
    vol: { title: 'Volume: QFEX and trade.xyz', lede: '7-day average of daily US dollar volume.' },
    scale: { label: 'Scale', index: 'Indexed', usd: 'Dollars' },
    index: 'Each line starts at 100',
    footnote: {
      oi: 'Excludes Lighter and Variational, which lack splittable non-crypto daily history.',
      vol: 'trade.xyz volume is base volume × close from Hyperliquid daily candles.',
    },
  },
  venues: {
    title: 'Tracked venues',
    lede: 'Non-crypto markets only; mixed venues include only their non-crypto listings.',
    cols: { venue: 'Venue', oi: 'Open interest', share: 'Share', change: '30 days', vol: '24h volume', vs: 'QFEX ÷ venue' },
    hints: {
      change: '30-day change in open interest for venues with daily history.',
      vs: 'Ratio of QFEX open interest to this venue’s open interest.',
    },
    mixed: 'Also lists crypto',
    footnote: 'Classified by the underlying asset: tokenized gold and crypto-linked stocks count as non-crypto.',
  },
  overlap: {
    title: 'Top {n} shared tickers',
    lede: 'Listed on both QFEX and trade.xyz; the {n} with the most QFEX 24-hour volume, sorted by QFEX share.',
    metric: { label: 'Measure', oi: 'Open interest', vol: '24h volume' },
    cols: { share: 'QFEX share' },
    footnote: 'QFEX share is QFEX ÷ (QFEX + trade.xyz). trade.xyz figures come from the Hyperliquid API.',
    row: '{symbol}: QFEX {a}, trade.xyz {b}, QFEX share {share}',
  },
}

export const hours = {
  title: 'Trading hours',
  description: 'Volume on QFEX measured against each reference market’s regular hours.',
  window: 'Measured {from} to {to} across the top {n} markets by 30-day volume.',
  excluded: 'Excludes {list}, which have no reference market.',
  closed: {
    title: 'Off-hours share',
    lede: 'Share of volume outside each reference market’s regular hours.',
    all: 'All {n} measured QFEX markets',
    gauge: 'off-hours',
    volume: 'Off-hours volume',
    of: 'of {total} measured',
  },
  vs: {
    title: 'Off-hours share, shared tickers',
    lede: 'Share of volume outside regular hours across the {n} measured markets listed on both venues, using the same window and session rules.',
  },
  trend: {
    title: 'Off-hours share over time',
    lede: { shared: 'Trailing 7 days, on the {n} measured markets both venues list.', all: 'Trailing 7 days, across the {n} measured markets.' },
    scope: { label: 'Markets', shared: 'Shared tickers', all: 'All measured' },
    stat: { latest: 'Latest', high: 'High', low: 'Low' },
  },
  sessions: {
    title: 'Volume by session',
    lede: 'Volume by reference market session at trade time.',
    byClass: 'Off-hours share by asset class',
  },
  heatmap: {
    title: 'Volume by hour of the week',
    lede: 'Average US dollar volume per hour, New York time.',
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
    footnote: 'Each cell averages that hour across the weeks measured.',
  },
  weekend: {
    title: 'Weekend price vs Monday open',
    lede: 'Each point represents one market over one weekend, measured from Friday’s close.',
    x: 'QFEX move (Sunday 18:00 ET)',
    y: 'Monday move (10:00 ET)',
    line: 'Weekend equals Monday',
    stat: {
      hit: { label: 'Direction matched', note: 'Weekend and Monday moved in the same direction, excluding moves under 0.1%; 50% equals random chance.' },
      corr: { label: 'Correlation', note: 'Pearson correlation between weekend and Monday moves.' },
      slope: { label: 'Slope', note: 'Monday’s move per point of weekend move, from a straight-line fit. 1.0 means the weekend price was right on average. One weekend shifts it a lot.' },
      err: { label: 'Median gap', note: 'Median absolute difference between the two moves, in percentage points.' },
      n: { label: 'Points', note: '{weekends} weekends', hint: '{markets} markets over {weekends} weekends.' },
      range: '{low} to {high}',
    },
    tooltip: { weekend: 'Weekend', monday: 'Monday', week: 'weekend of {date}' },
    aria: 'Scatter plot of weekend move against Monday move, {n} points.',
    points: '{n} pts',
    beyond: { one: '{n} move beyond ±{limit}% is pinned to the edge', many: '{n} moves beyond ±{limit}% are pinned to the edge' },
    footnote: 'The range under each figure leaves out one weekend at a time. {n} weekends is a small sample.',
  },
  byWeekend: {
    title: 'Direction matched, by weekend',
    lede: 'Share of markets whose weekend move matched the direction of Monday’s move.',
    series: 'Direction matched',
    tip: 'Weekend of {date}',
    markets: 'Markets',
    stat: { best: 'Best weekend', worst: 'Worst weekend', above: 'Weekends above 50%', of: 'of {n}' },
    footnote: 'Variation across weekends is wide, so the overall figure depends on which weekends are in the sample.',
  },
}

export const execution = {
  sample: 'Order books of the top {n} shared tickers by QFEX 24-hour volume, sampled {reads} times, {gap} apart, ending {asOf}. {closed} of tickers were read while their reference market was closed. A single point in time, not an average.',
  gap: { one: '1 second', many: '{n} seconds' },
  basis: {
    label: 'Cost basis',
    book: 'Order book only',
    fee: 'With taker fee',
    bookNote: 'Order-book slippage from mid price for a single market buy, excluding fees.',
    feeNote: 'Order-book slippage plus each venue’s base-tier taker fee without discounts; see Method for rates.',
  },
  kpi: {
    spread: { label: 'Median spread', note: 'Best bid to best ask across the {n} tickers read. Unchanged by basis.' },
    cost10k: { label: 'Median cost, $10k order', book: 'Slippage from the mid price, excluding fees.', fee: 'Slippage from the mid price plus the taker fee.' },
    cost100k: { label: 'Median cost, $100k order', book: 'Slippage from the mid price, excluding fees.', fee: 'Slippage from the mid price plus the taker fee.' },
    wins: {
      label: 'Cheaper on QFEX',
      note: 'Tickers read that are cheaper on QFEX under the selected basis. Counts only tickers where both order books can fill the order.',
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
    lede: 'Execution cost in bps (lower is cheaper).',
    off: 'A hollow dot is off the scale; its value is on the right.',
    bound: '≥ indicates a lower bound where the visible order book could not fill the order.',
  },
  depth: {
    title: 'Order-book depth',
    lede: 'US dollars resting within ±10 bps of mid price across both sides.',
    shown: 'Top {n} of {total} by QFEX depth.',
    bound: '≥ indicates a lower bound where the order-book read stopped short of 10 bps.',
  },
  table: {
    title: 'All readings',
    lede: '{n} tickers read on both venues.',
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
    median: { label: 'Median funding', note: 'Annualized funding rate (% APR); half of markets pay more, half less.' },
    avg: { label: 'Average funding', note: 'Open-interest-weighted funding rate (% APR); large markets move it.' },
    tbill: { label: '3-month T-bill', note: 'US Treasury yield, for comparison.' },
    positive: { label: 'Markets where longs pay', of: 'of {n} with funding' },
  },
  bullet: {
    title: 'Funding rate vs risk-free rate',
    lede: 'Long positions pay a funding rate in place of share financing; the 3-month US T-bill yield serves as the benchmark.',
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
    lede: 'Markets by annualized funding rate (% APR).',
    series: { shorts: 'Shorts pay', zero: 'Zero', longs: 'Longs pay' },
    axis: 'Annualized funding, by band',
    band: { below: 'Under {to}', between: '{from} to {to}', above: 'Over {from}', zero: 'Exactly {at}', fromZero: 'Above {from}, up to {to}' },
    paused: 'Funding is paused on {n} markets; they are counted at their last running rate.',
  },
  highest: { title: 'Highest funding', lede: 'Markets with the highest funding rates (open interest over {min}).' },
  lowest: { title: 'Lowest funding', lede: 'Markets with the lowest or most negative funding rates (open interest over {min}).' },
  cols: { market: 'Market', funding: 'Funding', oi: 'Open interest' },
}

export const traders = {
  title: 'Leaderboard',
  description: 'Public 30-day QFEX leaderboard: profit and loss, return, and equity.',
  window: 'Leaderboard for {from} to {to}.',
  profitableOnly: 'Lists profitable accounts only; accounts with net losses are excluded.',
  kpi: {
    pnl: { label: 'Combined profit', note: 'Sum across the {n} listed accounts.' },
  },
  dist: {
    title: 'Profit and loss by rank',
    lede: 'Each bar shows one ranked account.',
    series: { profit: 'Profit', loss: 'Loss' },
    tip: 'Rank {rank}',
    outlier: 'Rank {rank} ({pnl}) is left off the chart so the other bars stay readable.',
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
    empty: { title: 'No matching accounts', body: 'No username on the leaderboard contains this text.' },
    count: '{n} of {total} accounts',
    anonymous: 'Anonymous',
    cols: { rank: 'Rank', name: 'Trader', pnl: 'Profit and loss', ret: 'Return', equity: 'Equity', start: 'Start equity' },
    hints: { ret: 'Period return reported by QFEX.' },
  },
}

export const calendar = {
  title: 'This week',
  lede: 'Earnings for listed markets and major economic releases, next 7 days. Times are UTC.',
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

/** The design reference page at /design. Values (colours, sizes, motion) are read from the source files, not written here. */
export const design = {
  title: 'Design system',
  link: 'Design system',
  description: 'Colour, type, spacing, motion, charts and components used on this site. Values are read from the source files.',
  jump: 'Sections',
  nav: [
    { id: 'colour', label: 'Colour' },
    { id: 'chart-colour', label: 'Chart colour' },
    { id: 'type', label: 'Type' },
    { id: 'space', label: 'Space and depth' },
    { id: 'motion', label: 'Motion' },
    { id: 'components', label: 'Components' },
    { id: 'states', label: 'States' },
  ],
  colour: {
    title: 'Colour',
    note: 'Dark only. Greys are tinted toward the accent. Tokens are defined under @theme in src/app/globals.css.',
    ramps: { title: 'Ramps', lede: 'Each step, with its token and value.' },
    roles: {
      title: 'Surfaces and lines',
      lede: 'Surfaces step lighter as they come forward.',
      use: {
        sunken: 'Sidebar, sheet',
        page: 'Page background',
        well: 'Inputs, segmented track, formula blocks',
        card: 'Cards and tiles',
        raised: 'Selected control, row hover',
        control: 'Raised control face, scorecard lead cell',
        line: 'Gridlines, row dividers',
        'line-strong': 'Axis baselines',
      } as Record<string, string>,
    },
    text: {
      title: 'Text',
      lede: 'Contrast is measured against the card surface. Anything that carries information is ink-3 or brighter.',
      use: {
        ink: 'Figures, titles',
        'ink-2': 'Body text, tile labels, legends',
        'ink-3': 'Notes, footnotes, axis ticks, table headers',
        'ink-4': 'Empty-value dashes, placeholders, disabled controls',
      } as Record<string, string>,
      aa: 'Meets 4.5:1',
      below: 'Below 4.5:1',
      ratio: 'Contrast on card',
    },
    series: {
      title: 'Accent and series',
      lede: 'Colour follows the entity. Text never wears a series colour; a dot beside the label carries identity.',
      use: {
        accent: 'QFEX, the primary series, up',
        peri: 'Second series, trade.xyz',
        amber: 'Commodities',
        sky: 'Indices',
        rose: 'Currencies',
        up: 'Positive change',
        down: 'Negative change, with an arrow or sign',
      } as Record<string, string>,
    },
  },
  chart: {
    title: 'Chart colour',
    note: 'Defined in src/components/charts/tremor/chartColors.ts and src/lib/series.ts.',
    series: { title: 'Series keys', lede: 'The keys a chart accepts, and the token each one draws with.' },
    classes: { title: 'Asset classes', lede: 'Fixed order. A filter never repaints what is left.' },
    venues: { title: 'Venues', lede: 'QFEX and trade.xyz carry colour. The rest are grey, lightest first.' },
    sessions: { title: 'Sessions', lede: 'From the reference market open to the furthest from it.' },
    heat: {
      title: 'Heatmap scale',
      lede: 'Seven viridis steps, as drawn: each step is mixed {mix}% toward the {into} surface. Low to high.',
      peak: 'The busiest cell carries the peak shadow.',
      low: 'Low',
      high: 'High',
    },
    signed: { title: 'Positive and negative', lede: 'Up is the accent, down is coral. Always with an arrow or a sign.' },
  },
  type: {
    title: 'Type',
    note: 'Inter, variable, with the optical-size axis. Tabular figures (.num) in columns; proportional lining figures (.fig) for standalone numbers.',
    scale: { title: 'Scale', lede: 'Size, line height and tracking as rendered.' },
    cols: { token: 'Token', size: 'Size', line: 'Line', tracking: 'Tracking' },
    use: {
      xs: 'Notes, legends, ticks, axis units',
      sm: 'Table cells, ledes',
      base: 'Body, nav',
      md: 'Card titles, page description',
      lg: 'In-card stats, section titles',
      xl: 'Page title',
      '2xl': 'KPI figures',
      '3xl': 'Lead figure',
    } as Record<string, string>,
    sample: {
      title: 'Dashboard text',
      lede: 'Weights 400, 500 and 600. Figures are one string at one size, weight and colour.',
      figures: ['$184M', '1.8 bps', '3.88%', '−5.56 pts'],
      tickers: ['AAPL-USD', 'XAU-USD', 'NVDA-USD'],
      label: 'Open interest',
      note: 'vs previous 30 days',
      tabular: 'Tabular (.num)',
      proportional: 'Proportional (.fig)',
    },
  },
  space: {
    title: 'Space and depth',
    note: 'Spacing uses a 4px base. Light comes from above: each elevation is a top highlight plus a shadow that deepens with height.',
    spacing: { title: 'Spacing', lede: 'Steps in use, in px.' },
    radius: { title: 'Radius', lede: 'Bars use 2, controls 12, cards 22.' },
    depth: { title: 'Elevation', lede: 'Shadow tokens, flattest first.' },
    uses: {
      e0: 'Well: inputs, track',
      e1: 'Card',
      e2: 'Raised control',
      e3: 'Popover',
      e4: 'Sheet',
      lift: 'Card under the pointer',
      hero: 'Lead tile of a page',
      peak: 'Busiest heatmap cell',
      thumb: 'Selected segment',
    } as Record<string, string>,
  },
  motion: {
    title: 'Motion',
    note: 'Entrances play once. Hover changes are opacity only. Everything stops under reduced motion.',
    easing: { title: 'Easing and duration', lede: 'Tokens from globals.css.' },
    demo: {
      title: 'Demo',
      lede: 'Moves a block with the chosen curve and duration.',
      play: 'Play',
      reset: 'Reset',
      curve: 'Curve',
      reduced: 'Reduced motion is on. The block moves without animation.',
      full: 'Full motion is on.',
    },
  },
  components: {
    title: 'Components',
    note: 'Live examples with fixed sample data. Each shows its import path.',
    import: 'Import',
    items: {
      card: { name: 'Card', purpose: 'Container for one subject, with a title, lede, unit line and footnote.', path: "import { Card } from '@/components/ui/card'" },
      kpi: { name: 'Kpi, Stat', purpose: 'A tile for one figure with its change, and a smaller in-card stat.', path: "import { Kpi, Stat } from '@/components/ui/kpi'" },
      figure: { name: 'Figure', purpose: 'A formatted number at one size, weight and colour.', path: "import { Figure } from '@/components/ui/figure'" },
      delta: { name: 'Delta', purpose: 'A signed change with an arrow, as a chip or plain.', path: "import { Delta } from '@/components/ui/delta'" },
      badge: { name: 'SessionBadge, ClassTag', purpose: 'Session and asset class labels with their marks.', path: "import { SessionBadge, ClassTag } from '@/components/ui/badge'" },
      segmented: { name: 'Segmented, Chips', purpose: 'Single-choice controls: a segmented control for views, chips for filters.', path: "import { Segmented } from '@/components/ui/segmented'\nimport { Chips, Chip } from '@/components/ui/controls'" },
      hint: { name: 'Hint', purpose: 'A short explanation on hover, focus or tap.', path: "import { Hint } from '@/components/ui/hint'" },
      legend: { name: 'Legend', purpose: 'Series keys, as dots or line marks.', path: "import { Legend } from '@/components/ui/legend'" },
      categoryBar: { name: 'CategoryBar', purpose: 'One bar split into shares that add up to 100.', path: "import { CategoryBar } from '@/components/ui/category-bar'" },
      gauge: { name: 'Gauge', purpose: 'A share of a whole on a 270 degree arc.', path: "import { Gauge } from '@/components/ui/gauge'" },
      barList: { name: 'BarList', purpose: 'Ranked rows with a value and a capped bar.', path: "import { BarList } from '@/components/ui/bar-list'" },
      dataTable: { name: 'DataTable', purpose: 'A sortable table with a sticky header and fixed column widths.', path: "import { DataTable } from '@/components/ui/data-table'" },
      timeChart: { name: 'TimeChart', purpose: 'Capped bars, stacks, lines and areas over dates, with a legend and tooltip.', path: "import { TimeChart } from '@/components/charts/time-series'" },
      heatmap: { name: 'Heatmap', purpose: 'Hour-of-week grid, seven rows by 24 columns, in New York time.', path: "import { Heatmap } from '@/components/charts/heatmap'" },
      spark: { name: 'Spark', purpose: 'A word-sized line or bar chart with no axes.', path: "import { Spark } from '@/components/charts/spark'" },
    },
    sample: {
      cardTitle: 'Volume, 30 days',
      cardLede: 'Daily dollar volume across all markets.',
      cardUnit: 'Unit: $M',
      cardFoot: 'Footnotes say one thing the chart cannot.',
      kpiLabel: 'Volume, 30 days',
      kpiNote: 'vs previous 30 days',
      kpiHint: 'Sum of daily dollar volume for the last 30 days.',
      statLabel: 'Open interest',
      statLabel2: 'Active markets',
      statNote: 'Long side only',
      segmentedLabel: 'Measure',
      segmentedOptions: ['Volume', 'Open interest'],
      chipsLabel: 'Asset class',
      chipPressed: 'Active only',
      hintText: 'Open interest counts the long side of each position once.',
      legendLabels: { qfex: 'QFEX', xyz: 'trade.xyz' },
      barLabel: 'Share of volume',
      gaugeLabel: 'Off-hours share',
      gaugeValue: '38%',
      barItems: ['AAPL-USD', 'NVDA-USD', 'XAU-USD', 'TSLA-USD'],
      tableCaption: 'Sample markets',
      tableCols: { market: 'Market', volume: 'Volume', oi: 'Open interest', change: 'Change' },
      timeLabel: 'Daily volume, sample data',
      heatLabel: 'Volume by hour of the week, sample data',
      sparkLabel: 'Sample trend',
    },
  },
  states: {
    title: 'States',
    note: 'What a section shows while it loads, when it has nothing, and when it fails. Pictograms are from the Carbon set, in grey-500.',
    pictograms: {
      title: 'Pictograms',
      lede: 'One mark per card subject and one per empty state kind. Import from src/components/ui/pictogram.tsx and card-pictograms.ts.',
      path: "import { Pictogram, statePictograms } from '@/components/ui/pictogram'\nimport { cardPictograms } from '@/components/ui/card-pictograms'",
      sizes: 'Sizes: sm 32, md 40, lg 48, xl 64 px',
    },
    empty: {
      title: 'Empty and error',
      lede: 'Each kind says what happened and what the reader can do. Pass kind, and an action where there is one.',
      path: "import { Empty, Button } from '@/components/ui/empty'",
      kinds: {
        unavailable: 'unavailable',
        none: 'none',
        search: 'search',
        error: 'error',
        notFound: 'notFound',
      },
    },
    loading: {
      title: 'Loading',
      lede: 'Placeholders have the shape and size of what they stand for, so nothing moves when the content arrives. They appear after 240 ms, pulse in opacity only, and stay still under reduced motion.',
      path: "import { CardBones, KpiBones, PlotBones, TableBones } from '@/components/ui/skeleton'",
      kpi: 'KpiBones',
      plot: 'CardBones with PlotBones',
      table: 'CardBones flush with TableBones',
      list: 'CardBones with BarListBones',
      heat: 'CardBones with HeatBones',
    },
  },
}
