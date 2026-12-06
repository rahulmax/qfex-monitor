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
  exchange: { label: 'Exchange:', name: 'qfex.com', href: 'https://qfex.com' },
  builtBy: { label: 'Built by', name: 'rahulmax', href: 'https://rahulmax.com' },
  /** Where to find the person who built the site; the footer shows them as icons with these labels. */
  author: [
    { key: 'site', label: 'rahulmax.com', href: 'https://rahulmax.com' },
    { key: 'x', label: 'rahulmax on X', href: 'https://x.com/rahulmax' },
    { key: 'github', label: 'rahulmax on GitHub', href: 'https://github.com/rahulmax' },
  ],
  footer: {
    about: 'Volume, open interest, off-hours trading and venue comparison for QFEX, a perpetual futures exchange for stocks, indices, commodities and FX.',
    pagesLabel: 'Pages',
    referenceLabel: 'Reference',
    methodLink: 'Method',
    exchangeLink: 'QFEX',
  },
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
  designLink: 'Design system',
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
        { key: 'live', href: '/live', label: 'Live' },
        { key: 'events', href: '/events', label: 'Events' },
        { key: 'leaderboard', href: '/leaderboard', label: 'Leaderboard' },
      ],
    },
    { key: 'reference', label: 'Reference', items: [{ key: 'method', href: '/method', label: 'Method' }] },
  ],
} as const

export type NavKey = (typeof nav.groups)[number]['items'][number]['key']

export const common = {
  stale: {
    line: '{sections} {verb} from {date}: the latest update could not read {pronoun}.',
    verb: { one: 'is', many: 'are' },
    pronoun: { one: 'it', many: 'them' },
    and: 'and',
    earlier: 'an earlier read',
    sections: {
      share: 'Market share',
      xyzVolume: 'trade.xyz volume history',
      hours: 'Trading-hours figures',
      weekend: 'Weekend gap figures',
      execution: 'Execution',
      funding: 'Funding',
      traders: 'The leaderboard',
      calendar: 'The calendar',
      flows: 'Positioning',
      premium: 'Mark vs index premium',
    } as Record<string, string>,
  },
  asOf: 'As of',
  updated: 'Updated {ago}',
  /** The sidebar's data panel. */
  snapshot: 'Hourly snapshot',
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
  /** The ⓘ beside a card title, linking to its entry on the Method page. */
  method: 'How {title} is measured',
  /** Dated markers on time charts. */
  milestone: { class: 'First {class} market', markets: '{n} markets' },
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
      label: 'Fees, 30 days (est.)',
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
    cumulative: 'Cumulative volume',
    cumulativeLede: 'Running total of US dollar volume since launch.',
    mode: { label: 'Show', daily: 'Daily', cumulative: 'Cumulative' },
    stat: { total: 'Total in range', avg: 'Daily average', peak: 'Peak day' },
  },
  oi: {
    title: 'Open interest',
    lede: 'One-sided, at UTC day close.',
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
  map: {
    title: 'Market map',
    lede: {
      volume: 'Each tile is a market, sized by 24-hour volume and grouped by asset class.',
      oi: 'Each tile is a market, sized by open interest and grouped by asset class.',
    },
    by: { label: 'Size by', volume: 'Volume', oi: 'Open interest' },
    others: '{n} more',
    othersTip: '{n} smaller markets',
    aria: 'Market map sized by {measure}. Largest: {list}.',
    footnote: 'Markets too small for a readable tile are grouped into one tile per asset class.',
  },
  top: {
    title: 'Top markets',
    lede: { volume: 'Ranked by 24-hour US dollar volume.', oi: 'Ranked by open interest.' },
    by: { label: 'Rank by', volume: 'Volume', oi: 'Open interest' },
    link: 'All markets',
  },
}

export const live = {
  title: 'Live',
  description: 'Trades, mark price against the index, and activity across QFEX markets, as they happen.',
  status: {
    connecting: 'Connecting',
    live: 'Live',
    reconnecting: 'Reconnecting',
    paused: 'Paused while this tab is hidden',
  },
  source: 'From QFEX’s public market feed. Nothing is stored.',
  activity: {
    title: 'Since you opened this page',
    trades: 'Trades',
    volume: 'Volume',
    buyShare: 'Bought at market',
    largest: 'Largest trade',
    largestNote: '{market}, {side}',
  },
  gap: {
    title: 'Mark price vs index',
    lede: 'QFEX’s mark price against the index from the reference market, now. Positive means QFEX is above the index.',
    cols: { market: 'Market', mark: 'Mark', index: 'Index', gap: 'Gap', session: 'Session', volume: '24h volume' },
    hints: {
      gap: '(Mark − index) ÷ index, in basis points. The two readings are matched in time to within a second.',
      volume: 'Live rolling 24-hour volume.',
    },
    filterLabel: 'Markets',
    more: 'Show all {n}',
    less: 'Show top {n}',
    liquid: '24h volume over $100K',
    all: 'All',
    count: '{n} markets have an index from their reference market now.',
    internal: '{n} more are left out: their reference market is closed, so the index comes from QFEX’s own order book.',
    waiting: { title: 'Waiting for prices', body: 'The first readings arrive within a few seconds.' },
    none: { title: 'No market has an outside index now', body: 'Every reference market is closed. QFEX sets each index from its own order book until they reopen.' },
    footnote: 'Mark prices update about every 10 seconds; each is set against the index reading nearest to it in time. Prices in each market’s own currency.',
  },
  tape: {
    title: 'Trades',
    lede: 'Public trades across all QFEX markets, newest first.',
    cols: { time: 'Time (UTC)', market: 'Market', side: 'Side', size: 'Size', price: 'Price' },
    side: { buy: 'Buy', sell: 'Sell' },
    underDollar: '<$1',
    minLabel: 'Minimum size',
    min: { all: 'All', k1: '$1K+', k10: '$10K+', k100: '$100K+' },
    pause: 'Pause',
    resume: 'Resume',
    paused: 'Paused. {n} new trades since.',
    waiting: { title: 'Waiting for trades', body: 'Trades appear here as they happen. Weekends and nights can be quiet.' },
    none: { title: 'No trades this size yet', body: 'Choose a smaller minimum, or wait.' },
    footnote: 'Side is the side that took liquidity: a buy lifted an offer, a sell hit a bid. Size in US dollars. Shows the latest {n}.',
  },
}

/** One market, live: /live/[ticker]. */
export const market = {
  title: '{symbol} live',
  description: '{symbol} on QFEX as it trades: 1-minute candles, the index, and trade.xyz’s price where it lists the same market.',
  descriptionSolo: '{symbol} on QFEX as it trades: 1-minute candles, the index, and the trades.',
  source: 'From QFEX’s and Hyperliquid’s public feeds, in your browser. Nothing is stored. Times are UTC.',
  picker: {
    label: 'Choose a market',
    search: 'Search markets',
    classLabel: 'Asset class',
    all: 'All',
    xyz: 'On trade.xyz',
    xyzBadge: 'xyz',
    xyzBadgeTitle: 'trade.xyz lists this market too',
    current: 'Showing now',
    results: '{n} markets',
    resultsOne: '1 market',
    none: { title: 'No market matches', body: 'Try a shorter symbol, or clear the filters.' },
    clear: 'Clear filters',
    keys: '↑ ↓ to move, Enter to open, Esc to close',
    footnote: '24h change and volume from the hourly snapshot.',
  },
  back: 'All markets live',
  status: {
    qfex: 'QFEX',
    xyz: 'trade.xyz',
  },
  price: {
    title: 'Price',
    lede: 'QFEX’s 1-minute candles. The blue line is trade.xyz’s 1-minute close.',
    ledeSolo: 'QFEX’s 1-minute candles.',
    mark: 'QFEX mark',
    index: 'Index',
    indexOwn: 'From QFEX’s own book',
    indexOwnHint: 'The reference market is closed, so QFEX sets the index from its own order book.',
    markGap: 'Mark vs index',
    markGapHint: '(Mark − index) ÷ index, in basis points.',
    xyzMark: 'trade.xyz mark',
    venueGap: 'QFEX vs trade.xyz',
    venueGapHint: '(QFEX mark ÷ trade.xyz mark − 1), in basis points. Above zero means QFEX is higher.',
    legend: { qfex: 'QFEX', xyz: 'trade.xyz' },
    chartLabel: '{symbol} price on QFEX, 1-minute candles, last {h} hours',
    chartLabelBoth: '{symbol} price on QFEX, 1-minute candles, with trade.xyz’s 1-minute close, last {h} hours',
    footnote: 'Starts with the last {h} hours; the newest candle moves with each trade. Prices in {quote}{converted}. Charts drawn with TradingView Lightweight Charts.',
    converted: '; trade.xyz’s US dollar prices are converted at the snapshot’s exchange rate',
  },
  venues: {
    title: 'Both venues',
    titleSolo: 'Book and funding',
    cols: { what: 'Measure', qfex: 'QFEX', xyz: 'trade.xyz' },
    rows: {
      bid: 'Best bid',
      ask: 'Best ask',
      spread: 'Spread',
      funding: 'Funding, annualised',
      oi: 'Open interest',
      volume: '24h volume',
      updated: 'Last update',
    },
    paused: 'paused',
    seconds: '{n} s ago',
    minutes: '{n} min ago',
    waiting: 'Waiting',
    solo: 'trade.xyz does not list {symbol}.',
    footnote:
      'QFEX funding is from the hourly snapshot and accrues only in the market’s funding hours (rate × funding hours a week × 52.18). trade.xyz funds every hour (rate × 8,760). Open interest is one side, in US dollars.',
    footnoteSolo: 'Funding is from the hourly snapshot and accrues only in the market’s funding hours (rate × funding hours a week × 52.18). Open interest is one side, in US dollars.',
  },
  gap: {
    title: 'QFEX vs trade.xyz',
    lede: 'QFEX’s 1-minute close against trade.xyz’s, in basis points. Above zero means QFEX is higher.',
    now: 'Now, mark vs mark',
    chartLabel: 'Gap between QFEX and trade.xyz 1-minute closes for {symbol}, in basis points, last {h} hours',
    footnote: 'Closes are last trades. A minute with no trade on one venue keeps its last price, so a quiet book can show a gap that is only an old price.',
  },
  tape: {
    title: 'Trades',
    lede: 'QFEX trades in {symbol} since this page opened, newest first.',
    cols: { time: 'Time (UTC)', side: 'Side', size: 'Size', price: 'Price' },
    waiting: { title: 'Waiting for trades', body: 'Trades appear here as they happen. Some markets trade a few times an hour.' },
    footnote: 'Size in US dollars. Shows the latest {n}.',
  },
  notFound: {
    title: 'No market called {ticker}',
    body: 'It may have been delisted, or the address is wrong.',
  },
}

export const events = {
  title: 'Events',
  description: 'What moved QFEX markets and what is coming up: price moves, open interest, funding, listings, records, earnings, and key releases.',
  source: 'Checked every hour against QFEX’s public API. Kept for 30 days. Times are UTC.',
  feed: {
    title: 'Latest',
    lede: 'Newest first. Moves in the same hour and direction are shown together.',
    filterLabel: 'Show',
    filters: { all: 'All', move: 'Price moves', oi: 'Open interest', funding: 'Funding', market: 'Listings', calendar: 'Earnings and releases', record: 'Records' },
    today: 'Today',
    yesterday: 'Yesterday',
    allDay: 'All day',
    more: 'Show {n} more',
    none: { title: 'Nothing here yet', body: 'No events of this kind in the last 30 days.' },
    unavailable: { title: 'Events could not be read', body: 'The event store did not answer. Try again in a few minutes.' },
    footnote: 'An event is a change past a fixed threshold between two hourly checks. Method lists the thresholds.',
  },
  latest: {
    title: 'Latest events',
    lede: 'Price moves, funding, listings and releases from the last hourly checks. Times are UTC.',
    link: 'All events',
  },
  upcoming: {
    title: 'Next 48 hours',
    lede: 'Earnings for listed markets and key releases. Times are UTC.',
    none: 'Nothing scheduled in the next 48 hours.',
    link: 'This week on Overview',
  },
  /** One line per event. `{market}` is the market's name, set apart from the sentence. */
  line: {
    up: 'up',
    down: 'down',
    move: '{dir} {pct} in {span}',
    moveGroup: '{n} markets {dir} in {span}',
    oi: 'Open interest {dir} {pct} to {value}',
    funding: 'Funding at {apr} a year',
    fundingFrom: 'Funding at {apr} a year, from {from}',
    listing: 'Listed on QFEX',
    delisting: 'Delisted',
    leverageUp: 'Maximum leverage raised from {from} to {to}',
    leverageDown: 'Maximum leverage cut from {from} to {to}',
    earnings: 'Earnings out',
    recordVolume: 'Record day for QFEX volume: {value}',
    recordOi: 'Record open interest for QFEX: {value}',
    recordFrom: 'Previous high {value}',
    hour: { one: 'an hour', many: '{n} hours' },
    minutes: '{n} min',
    session: 'Reference market: {session}',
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
      longShare: 'Long',
      net7d: 'Net buying, 7d',
      spread: 'Spread',
    },
    hints: {
      funding: 'Current annualized funding rate. Positive values mean longs pay shorts.',
      session: 'Current session of the reference market.',
      oi: 'One-sided open interest in US dollars.',
      oiShare: 'Share of total QFEX open interest.',
      volChange: 'Volume over the last 7 complete UTC days vs previous 7 days.',
      price: 'In US dollars. Non-USD markets are converted at the current exchange rate.',
      longShare: 'Share of accounts holding a position in this market that are long. Counts accounts, not dollars.',
      net7d: 'Taker buys minus taker sells over the last 7 complete UTC days, in US dollars.',
      spread: 'Best ask minus best bid, as a share of the midpoint, in basis points. Live.',
    },
    longOf: '{long} long, {short} short',
    fundingPaused: 'Paused',
    local: '{value} {quote}',
    footnote:
      'Price (QFEX mark price), spread, 24h volume, and open interest update live from QFEX’s market feed. 24h change, funding, positioning, and session update hourly. All in US dollars; sparklines show the last 30 complete UTC days.',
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
  trends: {
    title: 'Positioning and order flow',
    note: 'Daily, from QFEX’s per-market history.',
    positioning: {
      title: 'Long and short positions',
      lede: 'Share of open positions that are long, at each UTC day’s close.',
      series: 'Long share',
      stat: { now: 'Long share, latest', longs: 'Long positions', shorts: 'Short positions' },
      tip: { long: 'Long positions', short: 'Short positions', share: 'Long share' },
      footnote: 'Counts positions, not dollars: an account holding three markets counts three times. Long and short open interest in dollars are always equal.',
    },
    buying: {
      title: 'Taker buy share',
      lede: 'Volume from orders that bought at market, as a share of all volume, trailing 7 days.',
      all: 'All markets',
      stat: { now: 'All markets, latest', net: 'Net taker buying in range' },
      footnote: 'Above 50%, buyers took more liquidity than sellers. A class appears once it has volume.',
    },
    concentration: {
      title: 'Ten largest markets',
      lede: 'Share held by the ten largest markets.',
      vol: 'Volume, trailing 7 days',
      oi: 'Open interest',
      stat: { vol: 'Volume share, latest', oi: 'OI share, latest' },
    },
    turnover: {
      title: 'Volume to open interest',
      lede: 'Average daily volume ÷ average open interest, trailing 7 days.',
      stat: { now: 'Latest' },
      footnote: 'A class appears once its open interest is over $1M.',
    },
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
      spark: 'QFEX share of combined volume, 7-day average, last 60 days',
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
  gap: {
    title: 'Price vs index, by session',
    lede: 'Distance from the last trade of each hour to QFEX’s index price, in basis points.',
    session: 'Session',
    median: 'Median gap',
    p90: '90th percentile',
    mean: 'Average, signed',
    hours: '{n} market-hours',
    footnote: 'QFEX’s index keeps moving while the reference market is closed, so this is the gap that funding prices, not the move since the close. Top {n} markets by 30-day volume, {from} to {to}. {dropped} market-hours more than 10% from the index are left out as bad index prints.',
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
    cost10k: { label: 'Median cost, $10k', book: 'Slippage from the mid price, excluding fees.', fee: 'Slippage from the mid price plus the taker fee.' },
    cost100k: { label: 'Median cost, $100k', book: 'Slippage from the mid price, excluding fees.', fee: 'Slippage from the mid price plus the taker fee.' },
    wins: {
      label: 'Cheaper on QFEX, $10k order',
      note: 'Tickers read where a $10k market buy costs less on QFEX than on trade.xyz, under the selected basis. Counts only tickers where both order books can fill the order.',
      value: '{wins} of {n}',
      venue: 'Cheaper on {venue}',
      even: 'Same cost: {list}',
      large: 'At $100k: {wins} of {n} cheaper on QFEX',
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
  cols: { date: 'Date', market: 'Market', release: 'Release' },
  past: 'Past',
  next: 'Next',
  link: 'All upcoming earnings',
  stale: 'QFEX last synced economic releases on {date}; times may have changed.',
  empty: { earnings: 'No earnings in the next 7 days.', economic: 'No releases in the next 7 days.' },
  until: {
    in: 'In {span}',
    past: '{span} ago',
    today: 'Today, time not set',
    tomorrow: 'Tomorrow, time not set',
    minute: { one: 'minute', many: 'minutes' },
    hour: { one: 'hour', many: 'hours' },
    day: { one: 'day', many: 'days' },
    week: { one: 'week', many: 'weeks' },
  },
}

export const session = {
  nowLabel: 'Reference market session',
  none: 'No reference market',
}
