/**
 * The method page: sources, definitions, estimates and limitations.
 *
 * Reference style. Each entry says what the number is, then how it is made.
 * Formulas are plain text, one per line. Keys are stable.
 *
 * Counts and dates that the snapshot carries are written as `{tokens}` and filled
 * on the page, so the text cannot drift from the data.
 */

export const method = {
  title: 'Method',
  description: 'Data sources, metric definitions, estimation methods, and known limitations.',
  toc: 'On this page',
  formula: 'Formula',
  usedOn: 'Used on',

  /**
   * Sentences made of snapshot figures. A body places one with `{key}`; the page fills its tokens,
   * and leaves the sentence out when the snapshot does not carry the figures. Each starts with a
   * space so that leaving it out leaves no gap.
   */
  facts: {
    candles: ' From {from} to {to} ({days} days), per-market candles report about 10 times that daily series; on those days, the daily series is used as the total and asset-class splits are scaled to match it.',
    measured: ' ({markets} excluding pre-IPO markets)',
    residual: {
      lead: ' Correlating the weekend move with the subsequent post-weekend move (Monday move minus weekend move) is {r} across all {weekends} weekends',
      /** The sign changes when one weekend is left out. */
      flips: ', so Monday tends to extend the weekend move; without the single most unusual weekend it is {min}, so Monday gives part of it back. The sign depends on one weekend; treat it as unsettled.',
      holds: '; with any one weekend left out, it ranges from {min} to {max}.',
    },
  },
  /** The study sizes the data layer is built to, used only when the snapshot lacks the section that reports them. */
  design: { hoursTop: 40, hoursDays: 28, weekendMarkets: 25, weekends: 12, reads: 3, gapSeconds: 1, tickers: 10 },

  sources: {
    id: 'sources',
    title: 'Sources',
    lede: 'Data is fetched from public endpoints that require no API key; the snapshot updates hourly. Live and the live columns on Markets read QFEX’s market feed directly in your browser.',
    cols: { source: 'Source', provides: 'Provides', used: 'Used for' },
    rows: [
      {
        key: 'qfex',
        name: 'QFEX public API',
        url: 'https://api.qfex.com',
        provides: 'Markets, prices, 24-hour volume, open interest, funding rates, order books, hourly and daily candles, per-market history of open interest, taker volume and accounts long and short, hourly index prices, reference market hours and holidays, leaderboard, and calendar.',
        used: 'All pages.',
      },
      {
        key: 'defillama',
        name: 'DefiLlama',
        url: 'https://defillama.com',
        provides: 'Daily open interest by venue.',
        used: 'Compare: daily history for trade.xyz and Ostium, and Ostium’s current open interest.',
      },
      {
        key: 'hyperliquid',
        name: 'Hyperliquid API',
        url: 'https://hyperliquid.xyz',
        provides: 'trade.xyz markets, open interest, 24-hour volume, daily and hourly candles, order books, and fee settings.',
        used: 'Compare and Trading hours. Each market’s live page reads trade.xyz’s price, book, funding and 1-minute candles from its websocket, in your browser.',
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
      {
        key: 'qfexFeed',
        name: 'QFEX market feed',
        url: 'https://docs.qfex.com/websocket/channels/mds/market_stats',
        provides: 'Best bid and offer, mark prices, rolling 24-hour volume, open interest, index prices, 1-minute candles, and public trades, streamed over a websocket.',
        used: 'Live, each market’s live page, and the price, spread, 24h volume, and open interest columns on Markets. Read in your browser; nothing is stored.',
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
        body: 'US dollar value of executed trades, counted once per trade (a $100 trade between buyer and seller counts as $100, not $200). Totals use QFEX’s daily series.{candles} Local-currency volume reported in that series for non-USD markets (won, yen, krona) is excluded.',
        formula: ['volume = Σ price × size, per trade'],
      },
      {
        key: 'growth',
        term: 'Growth and averages',
        body: 'Compares two equal periods: for volume and estimated fees, the last 30 complete UTC days against the previous 30 days; for open interest, the latest day-end close against the close 30 days earlier. The 7-day average is the mean of each day and the six preceding days. Indexed charts rebase each series to 100 on its first day in the selected range so venues of different scale can be compared.',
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
        body: 'Ratio of daily volume to end-of-day open interest, averaged over the last 30 complete UTC days. Higher turnover indicates shorter holding periods. The chart by asset class on Markets uses a trailing 7 days instead: average daily volume over the 7 days divided by average open interest over the same days. Class open interest comes from QFEX’s per-market history, in contracts, converted at each day’s closing price; a class is shown once its average is over $1M.',
        formula: ['turnover = mean of (daily volume ÷ end-of-day open interest)', 'by class = (7-day volume ÷ 7) ÷ (7-day open interest ÷ 7)'],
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
        body: 'Annualized funding rate paid by longs to shorts, scaled so markets with different funding intervals can be compared. Funding accrues only during each market’s funding hours (about 120 hours per week for US stocks, 168 for unscheduled markets), so scaling uses those hours rather than all hours in a year. When funding is paused at snapshot time, the last active rate is shown. A negative funding rate means shorts pay longs. The median is shown alongside the open-interest-weighted average because a single large market with an extreme rate can skew the average. Ranked highest and lowest lists exclude paused markets and markets with under $500K in open interest.',
        formula: ['annual rate = hourly rate × funding hours per week × 52.18', 'median = the middle market by annual rate', 'average = Σ (annual rate × open interest) ÷ Σ open interest'],
      },
      {
        key: 'sessions',
        term: 'Sessions',
        body: 'Reference market trading state, sampled every 5 minutes within each hourly candle in the reference market’s local time zone (adjusting for daylight saving time) and holiday calendar; hours straddling an open or close are split proportionally. Sessions are Open (regular hours), Extended (extended hours: pre-market and after-hours), Overnight (weekday hours outside Open and Extended), Weekend (Saturday or Sunday), and Holiday (weekday market holiday).',
        formula: null,
      },
      {
        key: 'closedShare',
        term: 'Off-hours share',
        body: 'Share of volume traded outside regular hours (extended hours, overnight, weekends, and holidays), measured from hourly candles across the top {hoursTop} markets by 30-day volume{measured} over the last {hoursDays} complete UTC days. Hours straddling an open or close are split proportionally by minutes in each session. Markets trading continuously with no reference market (such as OPENAI and ANTHROPIC) are excluded, and early-close days are not adjusted for because they are absent from the exchange calendar. The trade.xyz comparison applies the same session rules to trade.xyz hourly candles across shared tickers. The historical chart uses a trailing 7-day window because a single weekend day is 100% off-hours.',
        formula: ['share while closed = volume outside regular hours ÷ all volume'],
      },
      {
        key: 'heatmap',
        term: 'Hour-of-week volume',
        body: 'Average US dollar volume per hour of the week (New York time), summed across the top {hoursTop} markets by 30-day volume excluding markets with no reference market (OPENAI and ANTHROPIC). Each cell divides total volume by the number of times that hour occurred in the {hoursDays}-day window to account for daylight saving transitions.',
        formula: ['cell = volume in that hour of the week ÷ times the hour occurred'],
      },
      {
        key: 'weekend',
        term: 'Weekend and Monday moves',
        body: 'Measured from Friday’s 16:00 ET close (15:00 ET candle close) to Sunday at 18:00 ET (17:00 ET candle close) for the weekend move, and to Monday at 10:00 ET (30 minutes after regular open) for the Monday move. Covers the {weekendMarkets} markets with the highest 30-day volume among stocks and ETFs quoted in US dollars and the US100 and US500 indices, over the last {weekends} complete weekends, excluding weekends adjacent to US equity holidays and pre-IPO markets (OPENAI, ANTHROPIC) that lack a weekday close. Summary statistics include the linear regression slope of Monday moves on weekend moves and leave-one-weekend-out sensitivity ranges for hit rate, correlation, and slope.{residual}',
        formula: [
          'weekend move = Sunday price ÷ Friday close − 1',
          'Monday move = Monday 10:00 price ÷ Friday close − 1',
          'direction hit rate = weekends with the same sign ÷ weekends where both moves are at least 0.1%',
          'median gap = median of |weekend move − Monday move|',
        ],
      },
      {
        key: 'share',
        term: 'Share of open interest',
        body: 'QFEX open interest divided by total open interest across the tracked venues, all on one side: QFEX long side; trade.xyz contracts × mark price; Ostium at half the DefiLlama figure, which adds long and short; Lighter, as one venue made of its mainnet and Robinhood-chain instances, at half the open interest its own APIs report; Variational at the average of long and short, which are not matched. Lighter and Variational also list crypto; only stocks, ETFs, indices, commodities, and FX are counted, and gold-backed tokens (PAXG, XAUT) count as non-crypto, like the crypto-linked stocks QFEX lists. The ranking depends on these definitions: on Variational’s long side alone (about $199M, against $127M short) it would rank above QFEX; on the average used here it ranks below. The history chart covers QFEX, trade.xyz, and Ostium only; its latest point is the last complete day, while the headline uses live open interest.',
        formula: ['share = QFEX open interest ÷ Σ open interest of tracked venues'],
      },
      {
        key: 'volumeShare',
        term: 'Volume next to trade.xyz',
        body: 'QFEX volume as a share of QFEX and trade.xyz volume together, over the same days. trade.xyz daily volume is base volume × close from Hyperliquid daily candles, summed across its markets. Other venues do not publish a daily volume history that separates non-crypto markets, so the comparison is between these two.',
        formula: ['volume share = QFEX volume ÷ (QFEX volume + trade.xyz volume)'],
      },
      {
        key: 'positions',
        term: 'Long and short positions',
        body: 'QFEX reports, per market and per UTC day, the number of accounts holding a long position and the number holding a short one. The site adds these up across markets, so an account with positions in three markets counts three times, and shows the long count as a share of both. It counts accounts, not dollars: in dollars, long and short open interest are always equal. The Long column on Markets is the same share for one market, from the latest count.',
        formula: ['long share = Σ accounts long ÷ (Σ accounts long + Σ accounts short)'],
      },
      {
        key: 'takerFlow',
        term: 'Taker buy share and net buying',
        body: 'Every trade has a taker, the order that crossed the spread. QFEX reports, per market and per UTC day, the notional of trades whose taker bought and of trades whose taker sold. Taker buy share is the first as a share of both, over a trailing 7 days. Net buying is the first minus the second. Non-USD markets are converted at the current exchange rate. Over the last 30 days, taker buys plus taker sells match QFEX’s daily volume.',
        formula: ['taker buy share = Σ taker buy notional ÷ Σ (taker buy + taker sell notional)', 'net buying = Σ taker buy notional − Σ taker sell notional'],
      },
      {
        key: 'concentration',
        term: 'Ten largest markets',
        body: 'The share of the total held by the ten largest markets on each UTC day. For volume, markets are ranked by their volume over the trailing 7 days, so one busy day does not decide the ranking. For open interest, markets are ranked by one-sided open interest at the day’s close, from QFEX’s per-market history. Markets since delisted count on the days they traded.',
        formula: ['share = Σ ten largest ÷ Σ all markets'],
      },
      {
        key: 'marketMap',
        term: 'Market map',
        body: 'Every active market as a tile, its area proportional to 24-hour volume or to open interest, grouped by asset class. A market gets its own tile when that tile would be at least 40 × 40 px (32 × 32 on a phone), so how many are named depends on the screen; the rest are drawn as one tile per class, so the small ones stay legible as a group.',
        formula: null,
      },
      {
        key: 'indexGap',
        term: 'Price vs index',
        body: 'For each hour with a trade, the distance between the hour’s last trade and QFEX’s index price at the same moment, in basis points, grouped by the reference market’s session at the middle of the hour. QFEX’s index keeps moving while the reference market is closed, so the gap shows how far trading sits from QFEX’s own fair value, the gap that funding prices. It does not show how far the price moved since the reference market closed; the weekend study does that. Covers the top markets by 30-day volume over 28 days. Gaps over 10% are bad index prints and are left out.',
        formula: ['gap = (last trade ÷ index − 1) × 10,000'],
      },
      {
        key: 'markGap',
        term: 'Mark price vs index, live',
        body: 'On Live, each market’s current mark price against QFEX’s index price, in basis points. Each mark price (about every 10 seconds) is set against the index reading nearest to it in time; pairs more than 5 seconds apart are skipped. Only markets whose index currently comes from the reference market are shown. When the reference market is closed QFEX sets the index from its own order book, so those markets are left out and counted.',
        formula: ['gap = (mark price ÷ index − 1) × 10,000'],
      },
      {
        key: 'venueGap',
        term: 'QFEX vs trade.xyz, live',
        body: 'On a market’s live page, for markets trade.xyz also lists: QFEX’s price against trade.xyz’s, in basis points. The figure above the charts sets the two mark prices against each other as they arrive, about every second from each venue. The chart sets 1-minute closes against each other, for every minute both venues have a candle, over the last 6 hours and then as the page stays open. A close is the minute’s last trade, so a quiet minute on either venue shows an old price. Markets are paired by symbol, with known renames (US500 is SP500 on trade.xyz, US100 is XYZ100), and a pair is kept only when the two prices are within 10% of each other. For markets quoted in another currency, trade.xyz’s US dollar price is converted at the snapshot’s exchange rate.',
        formula: ['gap = (QFEX price ÷ trade.xyz price − 1) × 10,000'],
      },
      {
        key: 'tape',
        term: 'Trade side and size, live',
        body: 'Side is the side that took liquidity: a buy lifted an offer, a sell hit a bid. QFEX’s feed does not document the field; it was checked against the order book, where buys printed at the ask and sells at the bid. Size is contracts × price, converted to US dollars. “Bought at market” is the share of that dollar volume on the buy side.',
        formula: ['size = contracts × price × exchange rate', 'bought at market = buy volume ÷ all volume × 100'],
      },
      {
        key: 'events',
        term: 'Events',
        body: 'Once an hour a scan reads every QFEX market and compares it with the previous scan. It records a price move when QFEX’s index price moved at least 3% for a stock, 2% for a commodity, 1.5% for an index or 0.75% for a currency, and at least five times the market’s typical hourly move over the last week, scaled to the time between scans; markets with under $25K of 24-hour volume are skipped. The index is used, not the last trade, because in a thin hour one small trade can set the last price several percent away. A move followed within two hours by one at least half as large the other way is dropped, with its reversal. Open interest counts when it changes by a quarter or more and by at least $250K; funding when its annualised rate goes past ±50% while funding is running; leverage when the default maximum changes; listings when a market becomes active or is delisted. Earnings for listed markets and the key releases named under Limitations are added once their time has passed. Records are complete UTC days that beat every earlier day for QFEX’s total volume or open interest. Moves in the same hour and direction are shown on one line. Events are kept for 30 days. The first week was filled in from hourly index history, so open interest, funding and leverage events start with the scan.',
        formula: ['move = index now ÷ index at the previous scan − 1', 'threshold = max(class floor, 5 × typical hourly move × √(hours between scans))', 'typical hourly move = median of |hourly index change| over 7 days'],
      },
      {
        key: 'milestones',
        term: 'Chart markers',
        body: 'Dashed lines on the time charts mark dates taken from the data: the first trade in a new asset class, and the day the number of markets that had traded reached 50, 100, 150, 200, 250 or 300. The first week after launch has none.',
        formula: null,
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
        body: 'Estimated cost of an immediate market buy in bps, calculated by simulating fills across resting ask levels relative to the mid price. Spread is the difference between best bid and best ask in bps of the mid price. Order-book cost is shown by default because taker fees vary by tier; a toggle adds each market’s estimated taker fee. Each order book is sampled {reads} times, {gap} apart, and the median is kept. Values marked ≥ indicate a lower bound where the visible order book could not fill the full order.',
        formula: ['spread = (best ask − best bid) ÷ mid price × 10,000', 'book cost = (average fill price ÷ mid price − 1) × 10,000', 'cost with fee = book cost + taker fee'],
      },
      {
        key: 'qfexFee',
        term: 'QFEX taker fee',
        body: 'Base tier (tier 5) taker fee rate for every market: 10 bps on single stocks, 5 bps on indices, commodities, and FX. The depositor lifetime-lowest-tier promotion is ignored so both venues are compared at their entry rate.',
        formula: null,
      },
      {
        key: 'xyzFee',
        term: 'trade.xyz taker fee',
        body: 'Base taker fee rate with no volume or staking discount: 0.9 bps on growth-mode markets and 9 bps on the others (Hyperliquid’s 4.5 bps base, doubled for the deployer share, then reduced by 90% in growth mode). Active traders pay less.',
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
      { key: 'snapshot', body: 'Order-book metrics are point-in-time snapshots: {reads} reads, {gap} apart, of {tickers} tickers. Spread, slippage, and depth vary throughout the day and widen when the reference market is closed. Compare shows when the books were read and how many of the tickers were closed at that moment.' },
      { key: 'history', body: 'Funding shows current rates only; no per-market funding history is available from the public API. Open interest history is available per market from QFEX, and the exchange-wide series is used for headline totals.' },
      { key: 'longShort', body: 'Open interest has no long/short split in dollars: QFEX reports matched positions where longs equal shorts. Only the number of accounts long and short is reported, so the long share on Markets counts accounts, not money.' },
      { key: 'leaderboard', body: 'The public leaderboard lists only the top 100 profitable accounts by 30-day profit and loss; losing accounts are excluded. The return column uses the value reported by QFEX’s API rather than profit divided by starting equity.' },
      { key: 'venues', body: 'Market share covers only the tracked venues. Venues that do not publish open interest, or do not separate non-crypto markets, are excluded.' },
      { key: 'candles', body: 'From {from} to {to} ({days} days), per-market candles report about 10 times the volume of the exchange’s own daily series. The daily series is treated as authoritative and used for all totals. Asset-class volume in that period scales the candle breakdown down to the daily series total, so the class mix depends on that correction.' },
      { key: 'live', body: 'Live figures go from QFEX’s feed to your browser without checks against the hourly snapshot. The feed sends no history, so Live counts only trades since the page opened. Non-USD markets convert at the snapshot’s exchange rate, which updates hourly. The connection closes while the tab is hidden and reopens when it is shown.' },
      { key: 'today', body: 'Daily charts exclude the current partial UTC day and end at the last complete UTC day.' },
      { key: 'calendar', body: 'Earnings and economic release dates come from QFEX’s public API and may change. The economic list is filtered by name to US jobs (NFP), US CPI and PCE, FOMC, and central-bank rate decisions (ECB, BoE, BoJ, SNB, Riksbank, BoC, RBA, RBNZ, Copom, and others); other countries’ CPI, GDP, and sales releases are excluded. Confirm dates with official announcements.' },
    ],
  },
} as const
