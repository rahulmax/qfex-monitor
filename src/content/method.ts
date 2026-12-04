/**
 * The method page: sources, definitions, estimates and limitations.
 *
 * Reference style. Each entry says what the number is, then how it is made.
 * Formulas are plain text, one per line. Keys are stable.
 */

export const method = {
  title: 'Method',
  description: 'Where each number comes from, how it is calculated, and what it cannot tell you.',
  toc: 'On this page',
  formula: 'Formula',
  usedOn: 'Used on',

  sources: {
    id: 'sources',
    title: 'Sources',
    lede: 'Every figure is read from a public endpoint. None needs an API key. The snapshot rebuilds about once an hour.',
    cols: { source: 'Source', provides: 'Provides', used: 'Used for' },
    rows: [
      {
        key: 'qfex',
        name: 'QFEX public API',
        url: 'https://api.qfex.com',
        provides: 'Markets, prices, 24-hour volume, open interest, funding rates, order books, hourly and daily candles, reference-market hours and holidays, the leaderboard and the calendar.',
        used: 'Every page.',
      },
      {
        key: 'defillama',
        name: 'DefiLlama',
        url: 'https://defillama.com',
        provides: 'Daily open interest by venue.',
        used: 'Market share: history for the other venues, and current figures for Ostium and Lighter.',
      },
      {
        key: 'hyperliquid',
        name: 'Hyperliquid API',
        url: 'https://hyperliquid.xyz',
        provides: 'trade.xyz markets, open interest, 24-hour volume, order books and fee settings.',
        used: 'Market share and Execution.',
      },
      {
        key: 'variational',
        name: 'Variational API',
        url: 'https://variational.io',
        provides: 'Open interest and volume per listing.',
        used: 'Market share.',
      },
      {
        key: 'fred',
        name: 'FRED, Federal Reserve Bank of St. Louis',
        url: 'https://fred.stlouisfed.org/series/DGS3MO',
        provides: 'The 3-month US Treasury bill yield (series DGS3MO).',
        used: 'Funding.',
      },
      {
        key: 'fx',
        name: 'ExchangeRate-API open rates',
        url: 'https://open.er-api.com',
        provides: 'Daily exchange rates against the US dollar.',
        used: 'Converting markets quoted in other currencies.',
      },
    ],
  },

  definitions: {
    id: 'definitions',
    title: 'Definitions',
    lede: 'What each term means on this site.',
    items: [
      {
        key: 'volume',
        term: 'Volume',
        body: 'Dollar value of trades, counted once per trade. A trade between one buyer and one seller for $100 is $100 of volume, not $200.',
        formula: ['volume = Σ price × size, per trade'],
      },
      {
        key: 'oi',
        term: 'Open interest',
        body: 'Dollar value of open positions, one side only. On a perp exchange longs equal shorts, so one side is the whole picture. Counting both would double it.',
        formula: ['open interest = Σ long position size × mark price'],
      },
      {
        key: 'turnover',
        term: 'Turnover',
        body: 'How many times open interest trades in a day. High turnover means short holding periods. Averaged over the last 30 complete days.',
        formula: ['turnover = mean of (daily volume ÷ end-of-day open interest)'],
      },
      {
        key: 'classes',
        term: 'Asset classes',
        body: 'QFEX’s own categories, with stocks split by quote currency. US stocks are quoted in dollars. World stocks are quoted in another currency, such as won or yen. Indices, commodities and FX follow QFEX’s labels.',
        formula: null,
      },
      {
        key: 'funding',
        term: 'Funding, annualised',
        body: 'The rate longs pay shorts, scaled to a year so markets with different funding intervals compare. A negative rate means shorts pay longs.',
        formula: ['annual rate = rate per interval × intervals per day × 365', 'average = Σ (annual rate × open interest) ÷ Σ open interest'],
      },
      {
        key: 'sessions',
        term: 'Sessions',
        body: 'Where the reference market was when a trade happened, in that market’s own time zone and with its own holidays. Regular hours are the cash session. Extended hours are pre-market and after-hours. Overnight is any weekday time no session covers. Weekend and Holiday are what they say.',
        formula: null,
      },
      {
        key: 'closedShare',
        term: 'Share traded while closed',
        body: 'The part of volume traded outside regular hours. Measured on hourly candles for the 40 busiest markets over the last 28 days.',
        formula: ['share while closed = volume outside regular hours ÷ all volume'],
      },
      {
        key: 'heatmap',
        term: 'Hour-of-week volume',
        body: 'Average dollar volume in each hour of the week, New York time. Each cell is divided by how many times that hour occurred in the window, so a daylight-saving change does not tilt it.',
        formula: ['cell = volume in that hour of the week ÷ times the hour occurred'],
      },
      {
        key: 'weekend',
        term: 'Weekend and Monday moves',
        body: 'Both are measured from Friday’s close at 16:00 New York time. The weekend move ends on Sunday at 18:00. The Monday move ends 30 minutes after the open, at 10:00. Weekends next to a US market holiday are skipped. The 25 busiest US stocks and indices over the last 12 weekends are used.',
        formula: [
          'weekend move = Sunday price ÷ Friday close − 1',
          'Monday move = Monday 10:00 price ÷ Friday close − 1',
          'direction hit rate = weekends with the same sign ÷ weekends where both moves are at least 0.1%',
          'typical gap = median of |weekend move − Monday move|',
        ],
      },
      {
        key: 'share',
        term: 'Share of open interest',
        body: 'QFEX’s open interest as a share of the venues tracked. It is a share of this list, not of the whole market: venues that do not publish open interest are missing.',
        formula: ['share = QFEX open interest ÷ Σ open interest of tracked venues'],
      },
    ],
  },

  estimates: {
    id: 'estimates',
    title: 'Estimates',
    lede: 'These figures are worked out, not reported. Each one says how.',
    items: [
      {
        key: 'fees',
        term: 'Exchange fees',
        body: 'QFEX does not publish fee income. The estimate applies the published fee schedule to volume by asset class and gives a range. Every trade has one maker and one taker, so the rate is the maker fee plus the taker fee. The low end assumes every trade pays the lowest tier. The high end assumes every trade pays the base tier. Both are cut by the standard 10% trader rebate. The true figure sits between them.',
        formula: [
          'fees = Σ class volume × (maker + taker rate) × (1 − 10%)',
          'stocks: 1.5 bps low, 15 bps high',
          'indices, commodities, FX: 0.6 bps low, 7 bps high',
        ],
      },
      {
        key: 'cost',
        term: 'Cost to trade',
        body: 'What a market buy would cost right now, in basis points of the order. The order walks the ask side of the book until it is filled. The book cost is the average fill price against the mid price. The page shows it alone by default, because the fee a trader pays depends on their tier. A control adds the taker fee read for each market. Each book is read three times, a second apart, and the median is kept. A blank means the book was too thin to fill the order.',
        formula: ['book cost = (average fill price ÷ mid price − 1) × 10,000', 'cost with fee = book cost + taker fee'],
      },
      {
        key: 'qfexFee',
        term: 'QFEX taker fee',
        body: 'The lowest tier on the products QFEX lists as lowest-tier for depositors: 1.5 bps on stocks, 0.6 bps on the rest. The base tier elsewhere: 10 bps on stocks, 5 bps on the rest.',
        formula: null,
      },
      {
        key: 'xyzFee',
        term: 'trade.xyz taker fee',
        body: 'Hyperliquid’s base taker rate at the lowest volume tier, doubled for the deployer’s share, then cut by 90% where growth mode is on. Volume tiers and staking discounts are ignored, so an active trader pays less.',
        formula: null,
      },
      {
        key: 'depth',
        term: 'Depth',
        body: 'Dollars resting within 10 basis points of the mid price, bids and asks together.',
        formula: ['depth = Σ price × size, for orders within ±0.10% of mid'],
      },
      {
        key: 'fx',
        term: 'Currency conversion',
        body: 'QFEX reports volume and open interest for a non-dollar market in that market’s own currency. They are converted at today’s exchange rate, including past days. A large currency move would shift older figures slightly.',
        formula: ['dollars = local amount × today’s rate'],
      },
      {
        key: 'variational',
        term: 'Variational open interest',
        body: 'Variational lists crypto and non-crypto markets together. Non-crypto listings are picked by name. Its long and short sides do not match, so one-sided open interest is their average.',
        formula: ['open interest = (long side + short side) ÷ 2'],
      },
      {
        key: 'overlap',
        term: 'Same ticker, two venues',
        body: 'A QFEX market is paired with a trade.xyz market by symbol. The pair is kept only if the two prices agree within a small tolerance, which drops look-alikes that track something else.',
        formula: null,
      },
    ],
  },

  limitations: {
    id: 'limitations',
    title: 'Limitations',
    lede: 'What to keep in mind when reading these pages.',
    items: [
      { key: 'independent', body: 'This site is independent. QFEX has not reviewed it. Figures come from QFEX’s public API and are not audited.' },
      { key: 'snapshot', body: 'Order-book figures are a snapshot. Spread, cost and depth change through the day and are widest when the reference market is closed.' },
      { key: 'history', body: 'There is no per-market history for open interest or funding. Open interest history is exchange-wide; funding is the current rate only.' },
      { key: 'longShort', body: 'There is no long/short split. QFEX reports matched positions, so longs always equal shorts.' },
      { key: 'leaderboard', body: 'The leaderboard lists the top accounts only. It says little about the typical trader, and losing accounts are under-represented.' },
      { key: 'venues', body: 'Market share covers the venues listed. A venue that does not publish open interest, or publishes it in a way that cannot be split by asset type, is left out.' },
      { key: 'today', body: 'The current UTC day is partial, so daily charts stop at yesterday.' },
      { key: 'calendar', body: 'Calendar dates come from QFEX and can move. Check the company’s own announcement before relying on one.' },
    ],
  },
} as const
