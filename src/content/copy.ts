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
    'Volume, open interest, market share, trading hours, execution cost and funding for QFEX, the 24/7 perpetuals exchange for stocks, indices, commodities and currencies. Independent. Not affiliated with QFEX.',
  tagline: 'Independent analytics',
  disclaimer: 'Independent analytics. Not affiliated with QFEX.',
  notAdvice: 'Figures come from public APIs and can be wrong or late. Nothing here is investment advice.',
  sourcesLabel: 'Sources',
  sources: [
    { name: 'QFEX public API', href: 'https://qfex.com' },
    { name: 'DefiLlama', href: 'https://defillama.com' },
    { name: 'Hyperliquid API', href: 'https://hyperliquid.xyz' },
    { name: 'Variational API', href: 'https://variational.io' },
    { name: 'FRED', href: 'https://fred.stlouisfed.org' },
  ],
  methodLink: 'How each number is made',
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
        { key: 'hours', href: '/hours', label: 'Around the clock' },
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
  unit: { usd: 'US dollars', usdM: 'Unit: $M', pct: 'Unit: %', bps: 'Unit: bps', count: 'Unit: markets', apr: 'Unit: % a year' },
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
  world: { label: 'World stocks', short: 'World', note: 'Stocks quoted in another currency, shown in dollars.' },
  commodity: { label: 'Commodities', short: 'Cmdty', note: 'Metals and energy.' },
  index: { label: 'Indices', short: 'Index', note: 'Stock indices and volatility.' },
  fx: { label: 'Currencies', short: 'FX', note: 'Currency pairs.' },
}

export const sessions: Record<Session, { label: string; note: string }> = {
  open: { label: 'Open', note: 'The reference market is in its regular session.' },
  extended: { label: 'Extended', note: 'Pre-market or after-hours on the reference market.' },
  overnight: { label: 'Overnight', note: 'A weekday, with the reference market closed.' },
  weekend: { label: 'Weekend', note: 'Saturday or Sunday, with the reference market closed.' },
  holiday: { label: 'Holiday', note: 'A weekday market holiday.' },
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
    body: 'The source did not return anything on the last update. The page fills in when it does.',
  },
  chart: { title: 'Nothing to plot', body: 'There are no values in this range.' },
  table: { title: 'No rows match', body: 'Clear the search or pick another filter.', action: 'Clear filters' },
  error: {
    title: 'This page did not load',
    body: 'Something failed while reading the data. Try again; if it keeps failing, the source may be down.',
    action: 'Try again',
  },
  notFound: { title: 'No page at this address', body: 'The link may be old or mistyped.', action: 'Go to overview' },
}

export const overview = {
  title: 'Overview',
  description: 'Trading on QFEX at a glance: volume, open interest, what is traded, and when.',
  kpi: {
    vol24h: { label: 'Volume, last 24 hours', note: 'Notional traded across all markets.' },
    vol7d: { label: 'Last 7 days' },
    vol30d: { label: 'Volume, 30 days' },
    oi: { label: 'Open interest', note: 'One-sided: longs, which equal shorts.' },
    cumulative: { label: 'Volume since launch', note: 'Since {date}' },
    markets: { label: 'Active markets', note: 'Across {n} asset classes' },
    fees: {
      label: 'Fees, 30 days',
      note: 'Low estimate. High: {high}.',
      hint: 'QFEX does not publish fee income. The low figure assumes every trade paid the lowest fee tier. The high figure assumes the base tier. Method has the working.',
    },
    turnover: { label: 'Turnover', note: 'Daily volume ÷ open interest, 30-day average' },
    spark: 'Daily volume, last 30 days',
  },
  volume: {
    title: 'Daily volume',
    lede: 'Notional traded each UTC day.',
    footnote: 'Complete UTC days. Today is left out until it ends.',
    series: 'Volume',
    stat: { total: 'Total in range', avg: 'Daily average', peak: 'Busiest day' },
  },
  oi: {
    title: 'Open interest',
    lede: 'End of each UTC day, one-sided.',
    series: 'Open interest',
    stat: { now: 'Latest', change: 'Change in range', high: 'High in range' },
  },
  classStack: {
    title: 'Volume by asset class',
    lede: 'Daily volume split by what was traded.',
    mode: { label: 'Scale', abs: 'Dollars', pct: 'Share' },
  },
  mix: {
    title: 'Class mix',
    lede: 'Share of volume, last 30 days.',
    cols: { class: 'Asset class', share: 'Share', markets: 'markets' },
  },
  topVolume: { title: 'Busiest markets', lede: 'By volume, last 24 hours.' },
  topOi: { title: 'Largest positions', lede: 'By open interest now.' },
  hoursTeaser: {
    title: 'Around the clock',
    lede: 'Volume traded while the reference market was closed.',
    gauge: 'of volume traded off-hours',
    body: 'A stock exchange is open about 6.5 hours a weekday. QFEX trades all 168 hours of the week.',
    link: 'See trading by hour',
    window: '{from} to {to}, {n} busiest markets',
  },
}

export const markets = {
  title: 'Markets',
  description: 'Every market listed on QFEX, with price, activity and funding.',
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
      volume: 'Volume 24h',
      oi: 'Open interest',
      funding: 'Funding',
      leverage: 'Max leverage',
      session: 'Session',
      spark: 'Volume, 30 days',
    },
    hints: {
      funding: 'Current rate, annualised. Positive means longs pay shorts.',
      session: 'Where the reference market is right now.',
      oi: 'One-sided, in dollars.',
    },
    fundingPaused: 'Paused',
    footnote: 'Markets quoted in another currency are converted to dollars. Sparklines show the last 30 complete UTC days.',
  },
  summary: {
    title: 'Listed now',
    markets: 'Markets',
    volume: 'Volume 24h',
    oi: 'Open interest',
    perClass: 'Volume 24h by asset class',
  },
}

export const share = {
  title: 'Market share',
  description: 'QFEX next to other venues that list perpetuals on stocks, indices, commodities and currencies.',
  kpi: {
    share: { label: 'QFEX share of tracked open interest', note: 'QFEX ÷ all venues listed here, non-crypto markets only.', bar: 'Open interest by venue' },
    qfexOi: { label: 'QFEX open interest', spark: 'QFEX open interest, last 30 days' },
    total: { label: 'Tracked open interest', note: '{n} venues', leader: '{venue} holds {share}' },
    rank: { label: 'Rank by open interest', of: 'of {n} venues' },
    gauge: 'of tracked open interest',
  },
  history: {
    title: 'Open interest by venue',
    lede: 'Daily, one-sided. Venues that list only non-crypto markets.',
    footnote: 'Source: DefiLlama. A venue appears from its first day of data. Days it did not report are left blank.',
    scope: { label: 'Venues shown', all: 'All venues', rest: 'Without {venue}' },
  },
  sharePct: {
    title: 'QFEX share over time',
    lede: 'QFEX open interest as a share of the venues charted.',
    series: 'QFEX share',
    stat: { now: 'Latest', high: 'High in range', low: 'Low in range' },
    footnote: 'Every venue here is read from DefiLlama, so the level can differ from the figure at the top of the page, which uses the QFEX API.',
  },
  now: {
    title: 'Non-crypto open interest now',
    lede: 'Includes venues that also list crypto, counting only their non-crypto markets.',
    mixed: 'Also lists crypto',
  },
  overlap: {
    title: 'Same ticker, two venues',
    lede: 'Markets listed on both QFEX and trade.xyz.',
    metric: { label: 'Measure', oi: 'Open interest', vol: 'Volume 24h' },
    footnote: 'Bars share one scale per measure. trade.xyz figures come from the Hyperliquid API.',
    ratio: 'QFEX is {x} of trade.xyz',
    shown: 'Top {n} by QFEX figure.',
  },
}

export const hours = {
  title: 'Around the clock',
  description: 'When QFEX trades, measured against the hours of each reference market.',
  window: 'Measured {from} to {to}, on the {n} busiest markets.',
  heatmap: {
    title: 'Volume by hour of the week',
    lede: 'Average dollar volume in each hour, New York time.',
    legendLow: 'Less',
    legendHigh: 'More',
    cash: 'US cash session',
    cashNote: '09:30 to 16:00, Monday to Friday',
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    daysLong: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    cell: '{day} {hour}, New York time',
    perHour: 'average per hour',
    peak: 'Busiest hour',
    quiet: 'Quietest hour',
    ratio: 'Busiest ÷ quietest',
    footnote: 'Each cell is the average of that hour across the weeks measured.',
  },
  closed: {
    title: 'Traded while the market was closed',
    lede: 'Share of volume outside the regular session of the reference market.',
    gauge: 'off-hours',
    volume: 'Off-hours volume',
    of: 'of {total} measured',
    note: 'Everything except the Open session: extended hours, overnight, weekends and holidays.',
  },
  sessions: {
    title: 'Volume by session',
    lede: 'Where the reference market was when the trade happened.',
  },
  byClass: {
    title: 'Off-hours share by asset class',
    lede: 'Share of each class’s volume traded while its own reference market was closed.',
  },
  daily: {
    title: 'Open and closed, day by day',
    lede: 'Daily volume split by whether the reference market was open.',
    series: { open: 'Market open', closed: 'Market closed' },
  },
  weekend: {
    title: 'Weekend price vs Monday open',
    lede: 'Each dot is one market over one weekend. Both moves are measured from Friday’s close.',
    x: 'QFEX move by Sunday afternoon',
    y: 'Move 30 minutes after Monday’s open',
    line: 'Weekend equals Monday',
    stat: {
      hit: { label: 'Direction matched', note: 'Weekend and Monday moved the same way. Moves under 0.1% are left out.' },
      corr: { label: 'Correlation', note: 'Pearson, weekend move against Monday move.' },
      err: { label: 'Median gap', note: 'Absolute difference between the two moves, in percentage points.' },
      n: { label: 'Market-weekends', note: 'One market over one weekend counts once.' },
    },
    tooltip: { weekend: 'Weekend', monday: 'Monday', week: 'weekend of {date}' },
    aria: 'Scatter of weekend move against Monday move, {n} points.',
    points: '{n} pts',
    beyond: { one: '{n} move beyond ±{limit}% sits on the edge', many: '{n} moves beyond ±{limit}% sit on the edge' },
    footnote: 'A dot on the line means the weekend price on QFEX matched where the market opened on Monday.',
  },
}

export const execution = {
  title: 'Execution',
  description: 'What it costs to trade the same ticker on QFEX and on trade.xyz.',
  note: {
    title: 'A point-in-time read',
    body: 'Order books were read {reads} times, ending {asOf}. Spreads and depth change by the minute and by session. Treat these as a sample, not an average.',
  },
  basis: {
    label: 'Cost basis',
    book: 'Order book only',
    fee: 'With taker fee',
    bookNote: 'Slippage from the mid price for a single market buy. Fees are left out, because the fee depends on the trader’s tier.',
    feeNote:
      'Adds the taker fee read for each market: QFEX {qfex}, trade.xyz {xyz}. QFEX’s higher figures are its base tier. Lower tiers and the depositor rate cut them.',
    range: '{low} to {high} bps',
    single: '{value} bps',
  },
  kpi: {
    spread: { label: 'Median spread', note: 'Best bid to best ask, across tickers. The same on either basis.' },
    cost10k: { label: 'Median cost, $10k order', book: 'Slippage from the mid price. No fee.', fee: 'Slippage from the mid price, plus the taker fee.' },
    cost100k: { label: 'Median cost, $100k order', book: 'Slippage from the mid price. No fee.', fee: 'Slippage from the mid price, plus the taker fee.' },
    wins: {
      label: 'Cheaper on QFEX',
      note: 'Tickers where the order costs less on QFEX, on the basis selected. A ticker counts only when both books could fill the order.',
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
    lede: 'In basis points. Lower is cheaper.',
    off: 'A hollow dot is past the end of the scale. Its figure is on the right.',
    footnote: {
      spread: 'Spread is the gap between the best bid and the best ask.',
      book: 'Cost is the average fill price against the mid price, for a single market buy. No fee.',
      fee: 'Cost is slippage from the mid price plus the taker fee, for a single market buy.',
    },
  },
  depth: {
    title: 'Depth near the mid price',
    lede: 'Dollars resting within 10 bps of mid, both sides.',
  },
  table: {
    title: 'All readings',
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
      book: 'Slippage from the mid price only.',
      fee: 'The rate read for this market. QFEX: base tier, or the depositor rate where QFEX lists one.',
      total: 'Book cost plus the taker fee.',
    },
  },
}

export const funding = {
  title: 'Funding',
  description: 'What longs pay shorts to hold a position, annualised.',
  kpi: {
    avg: { label: 'Average funding', note: 'Weighted by open interest.' },
    tbill: { label: '3-month T-bill', note: 'US Treasury yield, for comparison.' },
    spread: {
      label: 'Funding minus T-bill',
      note: 'What a long pays above the risk-free rate.',
      noteBelow: 'A long pays this much less than the risk-free rate.',
    },
    positive: { label: 'Markets where longs pay', of: 'of {n} with funding' },
  },
  bullet: {
    title: 'Funding against the risk-free rate',
    lede: 'A long on a stock perp pays funding instead of financing the shares. The T-bill yield is the natural yardstick.',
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
    lede: 'Number of markets in each band of annualised funding.',
    series: { longs: 'Longs pay', shorts: 'Shorts pay' },
    tip: '{label} a year',
    unit: 'markets',
    axis: 'Annualised funding, by band',
    band: { below: 'Under {to}', between: '{from} to {to}', above: 'Over {from}' },
    footnote: 'Negative funding means shorts pay longs.',
  },
  highest: { title: 'Highest funding', lede: 'Longs pay the most here.' },
  lowest: { title: 'Lowest funding', lede: 'Longs pay the least, or get paid.' },
  cols: { market: 'Market', funding: 'Funding', oi: 'Open interest', daily: 'Per day' },
  points: '{n} pts',
  perDay: '{value} a day',
  paused: 'Funding is paused on {n} markets; they are left out.',
}

export const traders = {
  title: 'Traders',
  description: 'The public QFEX leaderboard: profit, return and account size.',
  window: 'Leaderboard for {from} to {to}.',
  kpi: {
    pnl: { label: 'Combined profit and loss', note: 'Sum across the {n} listed accounts.' },
    profitable: { label: 'Profitable accounts', of: 'of {n}' },
    equity: { label: 'Combined equity', note: 'End of the period.' },
    top: { label: 'Top account', note: 'Largest profit in the period.' },
  },
  dist: {
    title: 'Profit and loss by rank',
    lede: 'Each bar is one account, ordered by rank.',
    footnote: 'The leaderboard lists the top accounts only, so losses are under-represented.',
    series: { profit: 'Profit', loss: 'Loss' },
    tip: 'Rank {rank}',
    outlier: 'Rank {rank} made {pnl} and is left off the chart, so the other accounts can be read.',
  },
  conc: {
    title: 'Where the profit sits',
    lede: 'Share of all profit earned by the top accounts.',
    top1: 'Top account',
    top5: 'Top 5',
    top10: 'Top 10',
    next4: 'Ranks 2 to 5',
    next5: 'Ranks 6 to 10',
    rest: 'Everyone else',
    median: 'Median account',
    last: 'Rank {rank}',
    footnote: 'Profit only: accounts that lost money are left out of the total.',
  },
  table: {
    title: 'Leaderboard',
    search: 'Search traders',
    searchPlaceholder: 'Name',
    count: '{n} of {total} accounts',
    anonymous: 'Anonymous',
    cols: { rank: 'Rank', name: 'Trader', pnl: 'Profit and loss', ret: 'Return', equity: 'Equity', start: 'Start equity' },
    hints: { ret: 'Profit and loss ÷ starting equity.' },
  },
}

export const calendar = {
  title: 'Calendar',
  description: 'Upcoming earnings for listed markets, and economic releases that move them.',
  kind: { earnings: 'Earnings', economic: 'Economic' },
  filter: { label: 'Show', all: 'All', earnings: 'Earnings', economic: 'Economic' },
  today: 'Today',
  tomorrow: 'Tomorrow',
  inDays: 'In {n} days',
  timeUnknown: 'Time not set',
  volume: 'Volume 24h',
  oi: 'Open interest',
  events: '{n} events',
  event: '1 event',
  kpi: {
    next: { label: 'Next event' },
    earnings: { label: 'Earnings ahead', note: 'On listed markets.' },
    economic: { label: 'Economic releases ahead' },
    oiAtRisk: { label: 'Open interest in reporting markets', note: 'Markets with earnings on this list.' },
  },
  footnote: 'Times are UTC. Earnings dates can move; check the company’s own announcement.',
  list: 'Next 14 days',
  listLede: 'Earnings show the market’s volume and open interest on QFEX right now.',
  empty: { title: 'Nothing scheduled', body: 'No earnings or releases are on the calendar yet.' },
}

export const session = {
  nowLabel: 'Reference market now',
}
