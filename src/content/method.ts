/**
 * The method page: sources, definitions, estimates and limitations.
 *
 * Reference style. Each entry says what the number is, then how it is made.
 * Formulas are plain text, one per line. Keys are stable.
 */

export const method = {
  title: 'Method',
  description: 'Data sources, metric definitions, estimation methods, and known limitations.',
  toc: 'On this page',
  formula: 'Formula',
  usedOn: 'Used on',

  sources: {
    id: 'sources',
    title: 'Sources',
    lede: 'All data is fetched from public endpoints that require no API key. The snapshot updates every hour.',
    cols: { source: 'Source', provides: 'Provides', used: 'Used for' },
    rows: [
      {
        key: 'qfex',
        name: 'QFEX public API',
        url: 'https://api.qfex.com',
        provides: 'Markets, prices, 24-hour volume, open interest, funding rates, order books, hourly and daily candles, reference-market hours and holidays, leaderboard, and calendar.',
        used: 'All pages.',
      },
      {
        key: 'defillama',
        name: 'DefiLlama',
        url: 'https://defillama.com',
        provides: 'Daily open interest by venue.',
        used: 'Compare: the daily history for trade.xyz and Ostium, and Ostium’s current figure.',
      },
      {
        key: 'hyperliquid',
        name: 'Hyperliquid API',
        url: 'https://hyperliquid.xyz',
        provides: 'trade.xyz markets, open interest, 24-hour volume, daily and hourly candles, order books, and fee settings.',
        used: 'Compare and Around the clock.',
      },
      {
        key: 'variational',
        name: 'Variational API',
        url: 'https://variational.io',
        provides: 'Open interest and volume per listing.',
        used: 'Compare.',
      },
      {
        key: 'lighter',
        name: 'Lighter API',
        url: 'https://lighter.xyz',
        provides: 'Open interest per market.',
        used: 'Compare: Lighter’s non-crypto markets.',
      },
      {
        key: 'fred',
        name: 'FRED, Federal Reserve Bank of St. Louis',
        url: 'https://fred.stlouisfed.org/series/DGS3MO',
        provides: '3-month US Treasury bill yield (series DGS3MO).',
        used: 'Markets, funding view.',
      },
      {
        key: 'fx',
        name: 'ExchangeRate-API open rates',
        url: 'https://open.er-api.com',
        provides: 'Daily exchange rates against the US dollar.',
        used: 'Converting non-USD markets to US dollars.',
      },
    ],
  },

  definitions: {
    id: 'definitions',
    title: 'Definitions',
    lede: 'How each metric on this site is defined and calculated.',
    items: [
      {
        key: 'volume',
        term: 'Volume',
        body: 'US dollar value of executed trades, counted once per trade. A $100 trade between one buyer and one seller counts as $100 of volume, not $200. Totals use QFEX’s own daily series. From 16 April to 24 July 2026 (67 days) the per-market candles run about 10 times that series; on those days the series is treated as correct and the class split is scaled to it. Volume the series reports in local currency for non-USD markets (won, yen, krona) is removed from it.',
        formula: ['volume = Σ price × size, per trade'],
      },
      {
        key: 'growth',
        term: 'Growth and averages',
        body: 'A change compares two equal windows. For volume and estimated fees it is the last 30 complete UTC days against the 30 before. For open interest it is the latest day-end close against the close 30 days earlier. The 7-day average on the volume chart is the mean of a day and the six before it. An indexed chart sets every line to 100 on its first day in the range, so venues of very different size can be read on one scale.',
        formula: ['change = (this window ÷ previous window − 1) × 100', 'index = value ÷ value on the first day × 100'],
      },
      {
        key: 'oi',
        term: 'Open interest',
        body: 'One-sided US dollar value of open positions. Because longs equal shorts on a perpetual futures exchange, one side represents total open exposure. QFEX’s API reports two-sided open interest, so this site uses the long side (half the reported total) to match DefiLlama and other venues.',
        formula: ['open interest = Σ long position size × mark price'],
      },
      {
        key: 'turnover',
        term: 'Turnover',
        body: 'Ratio of daily volume to end-of-day open interest, averaged over the last 30 complete UTC days. Higher turnover indicates shorter holding periods.',
        formula: ['turnover = mean of (daily volume ÷ end-of-day open interest)'],
      },
      {
        key: 'classes',
        term: 'Asset classes',
        body: 'Based on QFEX’s categories, with equities split by quote currency. US stocks are quoted in US dollars; world stocks are quoted in other currencies (such as KRW, JPY, SEK, or CNY). Indices, commodities, and currencies follow QFEX’s labels.',
        formula: null,
      },
      {
        key: 'funding',
        term: 'Funding, annualized',
        body: 'Rate paid by longs to shorts, scaled to an annual rate so markets with different intervals can be compared. Funding accrues only during each market’s funding hours (about 120 a week for US stocks, 168 for markets with no schedule), so the rate is scaled over those hours, not over every hour of the year. When funding is paused at the moment of the snapshot, the last rate from while it was running is shown. A negative rate means shorts pay longs. The median leads because the average is weighted by open interest, so one large market with an extreme rate can carry it. The highest and lowest lists leave out markets with under $500K of open interest and markets where funding is paused.',
        formula: ['annual rate = hourly rate × funding hours per week × 52.18', 'median = the middle market by annual rate', 'average = Σ (annual rate × open interest) ÷ Σ open interest'],
      },
      {
        key: 'sessions',
        term: 'Sessions',
        body: 'Reference market state, checked every 5 minutes inside each hourly candle (an hour that straddles an open or close is split in proportion), in the reference market’s local time zone (daylight-saving aware) with its holiday calendar. Open is regular hours; Extended is pre-market and after-hours; Overnight is weekday hours outside Open and Extended; Weekend is Saturday or Sunday; Holiday is a weekday market holiday.',
        formula: null,
      },
      {
        key: 'closedShare',
        term: 'Off-hours share',
        body: 'Share of volume traded outside regular hours (extended hours, overnight, weekends, and holidays). Measured from hourly candles across the 40 busiest markets by 30-day volume (38 once the pre-IPO names are left out) over the last 28 complete UTC days. An hour that straddles an open or close is split in proportion to the minutes in each session. Markets open around the clock with no reference market (pre-IPO names such as OPENAI and ANTHROPIC) are left out. Early-close days are not in the exchange calendar and are not adjusted for. The trade.xyz figure applies the same rules to trade.xyz’s hourly candles, on the tickers both venues list. The chart over time uses a trailing 7 days, because a single weekend day is 100% off-hours.',
        formula: ['share while closed = volume outside regular hours ÷ all volume'],
      },
      {
        key: 'heatmap',
        term: 'Hour-of-week volume',
        body: 'Average US dollar volume in each hour of the week (New York time), summed across the 40 busiest markets by 30-day volume, less any with no reference market (the pre-IPO names OPENAI and ANTHROPIC). Each cell is divided by how many times that hour occurred in the 28-day window to adjust for daylight-saving changes.',
        formula: ['cell = volume in that hour of the week ÷ times the hour occurred'],
      },
      {
        key: 'weekend',
        term: 'Weekend and Monday moves',
        body: 'Measured from Friday’s 16:00 ET close (15:00 ET candle close). The weekend move ends Sunday at 18:00 ET (17:00 ET candle close); the Monday move is measured at 10:00 ET (30 minutes after regular open). Covers the top 25 US stocks plus US100 and US500 over the last 12 complete weekends, skipping weekends adjacent to a US equity holiday. Pre-IPO names (OPENAI, ANTHROPIC) have no weekday close and are left out. The summary also shows the Monday-on-weekend regression slope, and how the hit rate, correlation and slope change when each weekend is left out in turn. A further check correlates the weekend move with what happens after it (Monday move minus weekend move). Across all 12 weekends that is 0.27, so Monday tends to extend the weekend move; with the one most unusual weekend removed it falls to -0.16, so Monday gives part of it back. The sign hangs on a single weekend; treat it as unsettled.',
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
        body: 'QFEX open interest divided by total open interest across the tracked venues, all on one side: QFEX long side; trade.xyz contracts × mark price; Ostium at half the DefiLlama figure, which adds long and short; Lighter, as one venue made of its mainnet and Robinhood-chain instances, at half the open interest its own APIs report; Variational at the average of long and short, which are not matched. Lighter and Variational list crypto too; only stocks, ETFs, indices, commodities and FX are counted, and gold-backed tokens (PAXG, XAUT) count as non-crypto, like the crypto-linked stocks QFEX lists. The ranking depends on these definitions: on Variational’s long side alone (about $199M, against $127M short) it would rank above QFEX; on the average used here it ranks below. The history chart covers QFEX, trade.xyz and Ostium only; its latest point is the last complete day, while the headline uses live open interest.',
        formula: ['share = QFEX open interest ÷ Σ open interest of tracked venues'],
      },
      {
        key: 'volumeShare',
        term: 'Volume next to trade.xyz',
        body: 'QFEX volume as a share of QFEX and trade.xyz volume together, over the same days. trade.xyz daily volume is base volume × close from Hyperliquid daily candles, summed across its markets. Other venues do not publish a daily volume history that separates non-crypto markets, so the comparison is between these two.',
        formula: ['volume share = QFEX volume ÷ (QFEX volume + trade.xyz volume)'],
      },
    ],
  },

  estimates: {
    id: 'estimates',
    title: 'Estimates',
    lede: 'Estimated figures derived from public data rather than reported directly.',
    items: [
      {
        key: 'fees',
        term: 'Exchange fees',
        body: 'Estimate of exchange fee revenue, since QFEX does not publish fee income. Applies QFEX’s published fee schedule to volume by asset class, summing maker and taker rates per trade and subtracting the standard 10% trader rebate. The low estimate assumes tier 1 (lowest tier) on every trade; the high estimate assumes tier 5 (base tier). Builder codes and referral shares are excluded.',
        formula: [
          'fees = Σ class volume × (maker + taker rate) × (1 − 10%)',
          'stocks: 1.5 bps low, 15 bps high',
          'indices, commodities, FX: 0.6 bps low, 7 bps high',
        ],
      },
      {
        key: 'cost',
        term: 'Execution cost',
        body: 'Estimated cost of an immediate market buy, in basis points. Simulates filling the order across resting ask levels and compares the average fill price to the mid price. Spread is the gap between the best bid and the best ask, in basis points of the mid price. Order-book cost is shown by default because taker fees vary by tier; a toggle adds each market’s estimated taker fee. Each book is sampled three times, one second apart, and the median is kept. A cost marked as a floor means the visible book could not fill the whole order, so the real cost is at least that high.',
        formula: ['spread = (best ask − best bid) ÷ mid price × 10,000', 'book cost = (average fill price ÷ mid price − 1) × 10,000', 'cost with fee = book cost + taker fee'],
      },
      {
        key: 'qfexFee',
        term: 'QFEX taker fee',
        body: 'Base tier (tier 5) taker rate for every market: 10 bps on single stocks, 5 bps on indices, commodities and FX. The depositor lifetime-lowest-tier promotion is ignored so both venues are compared at their entry rate.',
        formula: null,
      },
      {
        key: 'xyzFee',
        term: 'trade.xyz taker fee',
        body: 'Base taker rate with no volume or staking discount: 0.9 bps on growth-mode markets and 9 bps on the others (Hyperliquid’s 4.5 bps base, doubled for the deployer share, then reduced by 90% in growth mode). Active traders pay less.',
        formula: null,
      },
      {
        key: 'depth',
        term: 'Order-book depth',
        body: 'US dollar value of resting bids and asks within 10 basis points (±0.10%) of the mid price. Hyperliquid books are re-read at coarser price grouping when the default 20 levels stop short of 10 bps. These grouped books are approximate, because their prices are bucketed. Where a book still does not reach 10 bps, the figure is what is visible and is marked as a lower bound.',
        formula: ['depth = Σ price × size, for orders within ±0.10% of mid'],
      },
      {
        key: 'fx',
        term: 'Currency conversion',
        body: 'QFEX reports volume and open interest for non-USD markets in local currency. Current and historical figures are converted to US dollars at the current exchange rate from ExchangeRate-API, so past currency moves are not reflected. Historical daily class volumes are scaled to match QFEX’s daily total when candle sums diverge.',
        formula: ['dollars = local amount × today’s rate'],
      },
      {
        key: 'variational',
        term: 'Variational open interest',
        body: 'Estimate of non-crypto open interest on Variational, which lists crypto and non-crypto markets together. Non-crypto listings are identified by name, so classification may not be exact. Because long and short sides differ, one-sided open interest is taken as their average. Gold-backed tokens (PAXG, XAUT) count as non-crypto.',
        formula: ['open interest = (long side + short side) ÷ 2'],
      },
      {
        key: 'overlap',
        term: 'Shared tickers',
        body: 'Pairs QFEX and trade.xyz markets by symbol (including known symbol aliases). Pairs are kept only when mark prices agree within 10%, excluding symbols that track different underlyings or units.',
        formula: null,
      },
    ],
  },

  limitations: {
    id: 'limitations',
    title: 'Limitations',
    lede: 'Known gaps and constraints in the underlying data.',
    items: [
      { key: 'independent', body: 'This site is independent and not affiliated with or reviewed by QFEX. Figures come from public APIs and are not audited.' },
      { key: 'snapshot', body: 'Order-book metrics are point-in-time snapshots: three reads, one second apart, of ten tickers. Spread, slippage, and depth vary throughout the day and widen when the reference market is closed. Compare shows when the books were read and how many of the tickers were closed at that moment.' },
      { key: 'history', body: 'Per-market history for open interest and funding is not available from the public API. Open interest history is exchange-wide; funding shows current rates only.' },
      { key: 'longShort', body: 'No long/short breakdown is available. QFEX reports matched positions where longs equal shorts.' },
      { key: 'leaderboard', body: 'The public leaderboard lists only profitable accounts (the top 100 by 30-day profit and loss), so every row is a winner and losing accounts are absent. The return column is the figure QFEX’s API reports, not profit divided by starting equity.' },
      { key: 'venues', body: 'Market share covers only the tracked venues. Venues that do not publish open interest, or do not separate non-crypto markets, are excluded.' },
      { key: 'candles', body: 'From 16 April to 24 July 2026 (67 days), per-market candles report about 10 times the volume of the exchange’s own daily series. The series is treated as right and is used for every total. Volume by asset class in that period is the candle split scaled down to the series total, so the class mix is sound but rests on that correction.' },
      { key: 'today', body: 'Daily charts exclude the current partial UTC day and end at the last complete UTC day.' },
      { key: 'calendar', body: 'Earnings and economic release dates come from QFEX’s public API and may change. The economic list is cut by name to US jobs (NFP), US CPI and PCE, FOMC, and central-bank rate decisions (ECB, BoE, BoJ, SNB, Riksbank, BoC, RBA, RBNZ, Copom and others). Other countries’ CPI, GDP and sales data are left out. Confirm dates with official announcements.' },
    ],
  },
} as const
