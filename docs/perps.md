# perps.study: what it shows for QFEX, and what we can take

Reviewed 7 Dec 2026, around 04:45 UTC, in a desktop browser. Pages read: the home page (`#home`) and every QFEX page (`#venue/qfex`, `/rwa`, `/funding`, `/open-interest`, `/events`, `/live`, `/wallets`, `/risk`), plus the market detail panel.

## Summary

perps.study covers ten venues with one template. Its QFEX pages go further than ours in three areas:

1. **Live microstructure.** Liquidations, price bands, order-book depth, spreads ranked across all markets, OI change in the last hour, and volume per minute split into buys and sells.
2. **QFEX's contract rules.** Leverage tiers and position limits, funding schedules per market, and the futures contract behind each index or commodity, with its roll dates and basis.
3. **Calendars.** A live board of which underlying markets are open, earnings with estimates, holidays, and macro releases.

We are ahead on analysis:

- Off-hours trading
- Weekend gaps
- Venue share against trade.xyz and others
- A method page
- Funding that counts only the hours a market funds
- The events feed
- Correct currency handling

perps.study gets some figures wrong:

- It shows Korean won as US dollars.
- It annualises funding as if every market funded every hour.
- Some of its summary statistics mean little.

Worth taking, in order:

1. Liquidations from the public trade feed, live in the browser.
2. A market hours board with countdowns.
3. A leverage and position-limit table.
4. Funding schedules and a next-funding countdown.
5. More on each market page: price band, depth ladder and history tabs.
6. Live rankings: OI movers, spreads, premium leaders, and volume per minute.
7. Realised volatility and correlation.
8. Index futures basis and roll calendar, once we find the source.

A daily liquidation history needs an always-on collector, because Vercel cannot hold a websocket open. See "Infrastructure" below.

## A correction: the public trade feed marks liquidations

Earlier I said a QFEX trade carries only ID, time, price, size and side. That was wrong.

A 45-second sample of `wss://mds.qfex.com/` (`trade`, all symbols, 105 trades) shows these fields on every message:

`sequence, type, trade_id, time, symbol, size, price, side, execution_type`

`execution_type` was `NEW` on all 105. perps.study says forced trades are marked `LIQUIDATION` and that "the liquidated side is the forced taker". It shows 64 liquidations by 04:46 UTC that day, so none landing in a 45-second sample is expected. Before building on the `LIQUIDATION` value, confirm it by recording the feed for an hour or two.

Trades still carry no account or address, so liquidations can be counted and valued but not tied to a trader.

## How perps.study is built

- **Pages:** a single-page app with hash routes. The QFEX pages share one sidebar: Pulse, RWA & Stocks, Funding Rates, Open Interest, Events Calendar, Live Explorer, Wallets, Risk & Liquidations. Analyze, Fees & Revenue and Deposits & Withdrawals are greyed out and not built yet.
- **Data:** the browser reads the site's own API (`/api/venue/qfex`, `/api/venue/qfex/series`, `/api/venue/qfex/ref`, `/api/venue-risk/qfex`), which collects from QFEX's REST API and websocket. Each page ends with a "QFEX market snapshot" time. Live sections say so and name the channel, e.g. `market_stats · underlier · minmax_price`.
- **Look:** dark teal-green panels, a monospace face for figures (JetBrains Mono), and a display face for headings.
  - The home page is a gold "network hub" diagram of the ten venues around a "core engine".
  - The top bar links to trading tools (Funding Arbitrage, Delta Neutral, Grid Bot, MM Bot), which are outside analytics. They did not open as pages when clicked.
- **Logos:** a real logo for some markets (NVDA, GOOGL, MSTR, SNDK, CL). Every other market gets a coloured circle with three letters (`BIT`, `US5`, `SAM`). SOXL shows the fund issuer's logo, which is the mistake we planned to avoid.

## Page by page

### Home (`#home`)

| Metric | How it is shown |
| --- | --- |
| 24h volume, open interest, TVL, volume ÷ OI, 24h trend per venue | One sortable table, ten rows. Volume has an inline bar, volume ÷ OI a pill, the trend a sparkline. Each row has an "Inspect" button. |

QFEX's row read $112M volume, $142M OI, $48.5M TVL and 0.79× volume ÷ OI. QFEX has the lowest turnover of the ten, because its OI is large for its volume.

### Pulse (`#venue/qfex`)

| Section | Metrics | How it is shown |
| --- | --- | --- |
| Hero | Lifetime volume; volume today (UTC); time since first trade | Lifetime volume is an odometer that ticks every second at an estimated rate ("estimate ticking at $1.30K/sec"), with a bar for how much of the UTC day has passed. Beside it, volume since 00:00 UTC from the live trade feed and a running clock since the first trade (14 Dec 2025). |
| Stat row | 24h volume (rolling), OI with 24h change, 24h liquidations (count, % longs), listed markets | Four tiles, each with a coloured dot and a caption line. |
| Exchange volume history | Daily volume since launch | Bar chart with D/W/M toggles, an expand button, and the latest value in the corner. |
| Total OI history | Daily one-sided OI since 25 Feb | Area chart, same toggles. |
| OI leaders | Top 10 markets by OI, share of total | Card grid (5 × 2), each card with value, share and a thin bar, tinted by asset class. |
| Funding heatmap | Annualised funding, 24 most extreme markets | Tile grid, green when longs pay and red when shorts pay, shaded by size. |
| Market heatmap | 24h volume rank and 24h change, top 48 | Three-column ranked list. Each bar's length is volume and its colour is the price change. |
| Realised volatility | 24h of 5-minute log returns, annualised, top 6 markets | Horizontal bars. The footnote gives the formula: √(365 × 24 × 12). |
| Return correlation | 6 × 6 matrix, 24h of matched 5-minute returns | Table with cells shaded by correlation. |
| Top gainers / losers | 5 each by 24h change | Lists with logo, price and a change pill. |
| Premium history | Hourly QFEX close vs the real-world price, 30 days, per market | Market dropdown and a Premium % / Prices toggle. Stat row: latest hour, 30-day average, highest, lowest, % of hours above the real price. Area chart below. |
| Leverage & position limits | Per market: max leverage, max position at 1×, max position at max leverage, cross or isolated margin, tiers | Stat row: markets, highest leverage (ANTHROPIC 50×), median (10×), largest position limit (US100 $100M at 1×), isolated-only count (121). Then a sortable table where clicking a row opens its leverage tiers. |

### Market detail panel (click any market row)

| Section | Metrics |
| --- | --- |
| Header | Price, 24h change, index price, 24h range, "Trade on QFEX" link |
| Stat row | OI (one-sided), 24h volume, funding (8h and APR), basis (mark vs oracle), max leverage, spread (BBO, $ and bps) |
| Price | 24h of 1-hour candles as an area chart, plus an order book balance bar (61% bids, "bid heavy") |
| Order book depth | 5 asks, mid with spread, 5 bids, USD size per level as a background bar |
| Live from QFEX | Price band (min and max allowed price, with the mark's position on a track: "orders outside this range are rejected"), premium to the real price, live spread, next funding countdown with APR |
| History | Tabs: funding APR (daily since listing), OI, long vs short, premium |
| Contract facts | Market ID, base asset, margin and quote (USDC), contract type, settlement (1 hour), status |

History tab details, from SAMSUNG-KRW:

- **Funding APR:** the daily average since listing (2 Apr), from QFEX `/funding` hourly history. Positive means longs pay.
- **Open interest:** daily, one side, in USD, worked out as QFEX `/open-interest` × the underlier close.
- **Long vs short:** two lines, the number of accounts holding a long and a short each day, from `/symbol-long-short`.
- **Premium:** hourly for 30 days, QFEX close vs the real-world price, with a zero line.

### Per-market page: theirs vs ours

Their market view is a modal over the table. The address stays `#venue/qfex/rwa` when it opens, so a market can't be linked, bookmarked or shared, and search engines never see it. Ours is a page per market (`/live/SAMSUNG-KRW`), which is better. Keep it that way.

| | perps.study panel | Our `/live/[ticker]` |
| --- | --- | --- |
| Address | None; a modal on the table page | Its own URL, and a picker to jump between markets |
| Price chart | 24h of 1-hour candles as an area, a snapshot | 1-minute candles, live, with trade.xyz's close as a line |
| Index | Index price and "basis" (mark vs oracle) | Index, mark vs index in bps, and a note when QFEX sets the index from its own book |
| Other venue | None | trade.xyz mark, gap in bps, and a gap chart over time |
| Book | 5-level depth ladder with USD bars, bid/ask balance bar | Best bid, best ask, spread |
| Price band | Min and max allowed price on a track | None |
| Funding | Rate, "8h", APR, next-funding countdown | APR over funding hours, paused flag |
| OI, volume | Stat tiles | Rows in the venues table, beside trade.xyz's |
| Max leverage | Stat tile | None |
| 24h change and range | In the header | None |
| Holders | Long vs short history tab | None |
| History | Tabs: funding since listing, OI, long vs short, premium (30 days) | None beyond the live chart's hours |
| Trades | None per market | Live tape since the page opened |
| Contract facts | Market ID, margin asset, settlement, status | None |
| Trade link | "Trade on QFEX" button | None |
| Currency | Won shown as dollars (see below) | Converted to dollars where it's a dollar figure |

What to take, in order of value:

1. **History tabs** (funding since listing, OI, long vs short holders, premium). This is the biggest gap. Our page is all live, so it says nothing about how the market has behaved over weeks. The data is all from QFEX REST, and the snapshot already reads most of it.
2. **A header with 24h change, 24h range, max leverage and the market's session** (open, closed, funding paused, and a countdown to the next change).
3. **Depth ladder and bid/ask balance**, live from the book we already subscribe to.
4. **Price band**, if `minmax_price` is public. Shown as a track with the mark's distance to each limit.
5. **Next-funding countdown**, which needs the funding schedule so it can say "paused until Sunday 23:00 UTC" rather than counting to an hour that won't fund.
6. **Contract facts and a "Trade on QFEX" link** in a footer row.
7. **Liquidations marked in our tape**, once `execution_type` is confirmed.

Things on their panel not to take: the 24h 1-hour area chart (our live candles replace it), "Funding 8H" (hourly × 8, ignoring pauses), and the modal itself.

### RWA & Stocks (`/rwa`)

- **Stat row:** live markets (7 commodities, 230 stocks and ETFs), RWA OI, RWA 24h volume, cumulative volume. All QFEX markets are RWA, so the percentages read 100%.
- **Class comparison:** two cards, Commodities and Stocks. Each shows OI, 24h volume, cumulative volume and its markets.
  - Indices sit under Stocks; they have no Index class.
- **Index futures basis:** a card each for US100 and US500.
  - The front-month future (NQZ6, ESZ6).
  - The latest future and spot settlements and the basis between them.
  - Next roll date with a countdown, contract expiry, and next contract.
  - A 90-day basis sparkline with low, average and high.
  - The heading says QFEX's index perps track the front-month future.
- **Commodity futures roll calendar:** CL, COPPER and NATGAS, each with current contract, roll date with countdown, expiry and next contract.
  - A note lists the Korean markets with no recent settlement.
- **RWA volume history:** daily volume stacked by class with a cumulative line, and cumulative volume by class. Series chips toggle each line, and a "Deselect all" button clears them.
- **All markets table:** class tabs with counts and a search box.
  - Columns: market (with logo and company name), sector, mark, 24h change, funding 8h, APR, OI, 24h volume, max leverage.
  - 25 rows per page. Clicking a row opens the detail panel.

### Funding Rates (`/funding`)

- **Stat row:**
  - average APR of the top 10 by volume
  - markets where longs pay (43) and where shorts pay (48)
  - highest APR (TE +849.72%) and lowest (NATGAS −578.16%)
  - next funding countdown ("hourly funding · all markets")
- **Funding APR by market:** the 24 largest absolute rates as a ranked bar list in two columns.
- **Funding board:** a sortable table with current rate, 8h rate, APR, OI, and time to next funding.
- **Funding schedule** (from QFEX `/funding-schedules`):
  - Stat row: markets accruing now (332 of 338), paused now, 24/7 markets, distinct schedules (13).
  - A table with one row per schedule: market count and examples, Accruing or Paused with the next change and a countdown, the funding hours for each weekday, and the time zone.
  - Examples: US equities fund around the clock Monday to Thursday, stop Friday 20:00 New York time and restart Sunday. Korea funds only 09:00 to 15:30 Seoul time on weekdays. Pre-IPO markets fund 24/7.

### Open Interest (`/open-interest`)

- **Stat row:**
  - total OI, largest market, 24h volume ÷ OI, active markets
  - long holders (2,294) and short holders (1,336), "summed per market, not unique users"
  - long share of holders (63.2%), markets with holders
- **OI over time:** a "since launch" (daily) and "30 days" (hourly) toggle.
- **OI market share:** a donut of the top 9 plus Others. Others is 82%.
- **OI movers, last hour:** OI added (top 10) and OI removed (top 10) as two bar lists, each with dollar and percent change.
- **Long vs short users over time:** two lines since 27 Feb, plus an area chart of the long share below.
- **Long vs short holders by market:** the 20 most-held markets, with long and short counts, an 8-day sparkline of long share, the change in percentage points over 8 days, and long %.
- **OI by market table:** includes an "OI utilisation" column that reads "Coming soon".

### Events Calendar (`/events`)

- **Stat row:**
  - underlying markets open now (6 of 9)
  - next holiday
  - earnings in the next 7 days
  - next high-impact macro release, with countdown
- **Market hours board:** a card per underlying market: US equities, Korea, Japan, China, Sweden, US index futures, US metals, US commodity futures (separate cards for oil, gas, Brent, uranium), and pre-IPO.
  - Each card shows Open or Closed, when it next changes, a large countdown, and the QFEX markets it covers.
  - Open cards are tinted green.
- **Earnings:** Upcoming (22) and Recent results (7d) tabs, with company search.
  - Grouped by day with "Today", "Tomorrow" and "In n days" labels.
  - Columns: logo, session (BMO or AMC), EPS estimate, revenue estimate, fiscal quarter. Results show actual vs estimate.
- **Holidays:** real-market closures in the next 60 days, grouped by date as pills ("US Equities · Christmas Day").
- **Economic calendar:** Upcoming, Released, High impact and All tabs.
  - Grouped by day. Columns: UTC time, country code, event, impact, actual, forecast, previous.
  - The actual is green when above the forecast and red when below.

### Live Explorer (`/live`)

- **Live strip:** a "Live" chip with trades per minute, dollars per minute, and the time since the last trade.
- **Stat row:**
  - trades today (389,848) and volume today
  - buy and sell split (68.1% buy)
  - markets traded today (186 of 237)
  - trades per minute and volume per minute (5-minute averages)
  - rolling 24h volume from QFEX's API
  - biggest trade today
- **Volume per minute:** the last 60 minutes, buy and sell stacked. Clicking a bar shows its details.
- **Live trades:** every market. Columns: time, market, side, price, size, value. An "All trades" button opens the last 500.
- **Most traded markets today:** a ranked bar list where each bar is split by buy and sell volume.
- **Biggest trades today:** the 10 largest single fills.
- **Tightest and widest spreads:** two bar lists in basis points, for markets with 24h volume.
- **Premium to real price:** the 10 most above and the 10 most below the index, live.
- **Footnote:** trades carry no wallet, so traders aren't shown. This sits oddly with the Risk page, which shows liquidations from the same feed.

### Wallets (`/wallets`), the trader leaderboard

- **Stat row:**
  - top-100 combined PnL
  - #1 trader
  - median return and % with a positive return
  - top-10 share of PnL
  - median PnL, top-100 equity, window
- **Window toggles:** 1D, 1W, 1M, YTD and All. A PnL / Return toggle and a username search.
- **Table:** rank, trader, PnL, return, start equity, end equity. 15 rows per page.
- **Return distribution:** counts per return bucket (below 0%, 0–10%, … 200%+).
- **PnL concentration:** share of the top 100's PnL held by rank 1, ranks 2–10, 11–25 and 26–100.

### Risk & Liquidations (`/risk`)

- **Stat row:**
  - liquidations today (count and value)
  - longs and shorts liquidated (value and count)
  - biggest liquidation
  - markets hit
  - recorded so far ($6.18M, 4,781 liquidations since 19 Nov)
  - tightest price band (closest market to its limit)
- **Live liquidations:** a list with time, market, side liquidated, price, value.
- **Liquidations by market today:** a bar list where each bar is split into longs (red) and shorts (green).
- **Daily liquidations:** stacked bars of longs vs shorts per UTC day since 19 Nov, "recorded by perps.study from QFEX's public trade stream". Hovering a bar shows that day.
- **Closest to price band:** the 10 markets nearest the edge of QFEX's allowed price range, as % to the upper or lower limit.
- **Footnote:** positions are private. Liquidations are trades marked LIQUIDATION, and the liquidated side is the forced taker.

## How they present things: patterns worth keeping

1. **Every stat tile has a caption that says what the number is.** For example "Since 00:00 UTC", "Rolling 24h, QFEX contracts API", "Summed per market, not unique users", "Reported one-side". We do this in places. Doing it on every tile is the habit to copy.
2. **Paired ranked lists** split into opposite sides: OI added / removed, tightest / widest spreads, above / below the index, gainers / losers. One layout, used five times, reads instantly.
3. **Bars split by side:** each market's bar divided into buy and sell, or longs and shorts. It shows direction and size in one mark.
4. **Countdowns everywhere a time matters:** next funding, next roll, market open and close, next holiday, next macro release. They make the site feel live without any new data.
5. **Status cards for market hours,** tinted when open, with the countdown as the largest figure.
6. **A row opens a full detail panel** with depth, history tabs and contract facts, without leaving the table.
7. **The source is named on every chart** ("QFEX /funding hourly history", "QFEX native 5-minute closed candles"), and the channel names on live blocks.
8. **Series chips that toggle lines,** with a "Deselect all" button.
9. **Day-grouped tables** for calendars, with relative labels ("Today", "In 3 days").

Patterns not to copy:

- **The lifetime-volume odometer.** It ticks at an estimated rate, so the last digits are made up.
- **A donut where Others is 82%.** A ranked bar list with a share column says more.
- **The network-hub hero and the gold styling.** They say nothing about the data.
- **25-row pages for 237 markets.** Our single sorted table with search works better.

## Accuracy problems we must not repeat

- **Korean won shown as dollars.**
  - SAMSUNG-KRW's mark reads "$186,060" and its 24h volume "$16.1M". HYUNDAI-KRW reads "$16.0M".
  - Our snapshot has Samsung's 24h volume at about $1.4K, because QFEX reports these markets in won.
  - Open interest has the same fault: their Samsung panel shows $1.06M, ours $728. The gap is the won rate. Their OI history tab peaks at "$5.33M" on the same basis, and their price band and depth ladder are in won with dollar signs.
  - Samsung's funding shows +4.97% APR on their panel against our 1.35%. Korea funds about 32.5 hours a week, so annualising over 8,760 hours overstates a given rate about 5.2 times (8,760 ÷ 1,696). The readings were taken hours apart, so the rates differ too.
  - This puts two Korean stocks at #2 and #3 on the market heatmap and at #1 and #2 on "Most traded today". It adds about $32M to their 24h volume, and it inflates their biggest-trade list.
  - Their daily volume chart reads $47.5M for the latest day, close to our $48.5M rolling 24h from the hourly snapshot. So their history series looks right and their live sums do not.
  - Their lifetime figure ($49.5B) is well above our volume since launch ($36.2B). Some of the gap may be this bug and some the candle-volume anomaly we found in April–July. Not checked.
- **Funding annualised as if every market funded 24/7.**
  - APR is the hourly rate × 8,760, and "Funding 8H" is the hourly rate × 8.
  - Their own schedule table shows most markets pause for the weekend, and Korea funds 6.5 hours a weekday. That makes "TE +849.72%" or "NATGAS −578.16%" overstated.
  - We annualise with the hours each market actually funds. Keep that, and say why on the method page.
- **"Positive return: 100%" and "Median return" over the top 100 by PnL.** The list is chosen by profit, so every account in it is up by definition. These tell a reader nothing about QFEX traders in general.
- **Widest spreads of 3,000–6,700 bps.** These are markets with empty books. A spread ranking needs a minimum depth or volume floor, or it lists dead markets.
- **Repeated trades.** The live tape showed 30 identical OPENAI rows (sell 0.228 at 1,234.2, same second). These may be real fills of one order. Grouping fills by taker and time would make the tape readable.
- **Tiny liquidations.** The liquidation list includes fills of $1.51 and $5.20. Either the liquidated side has many tiny fills, or dust is being counted; worth a minimum value or grouping by order.

## Data sources they use that we don't (yet)

| Data | Source | Notes |
| --- | --- | --- |
| Liquidations | `trade` channel, `execution_type` | Live in the browser. History needs a collector. |
| Price bands (min/max allowed price) | Websocket `minmax_price` channel | Channel named on their market panel. Not yet tried by us. |
| Order book depth | QFEX websocket or REST order book | We already sample books for Compare's execution scorecard. |
| Funding schedules | REST `/funding-schedules` | 13 schedules, with weekday hours and time zone. |
| Funding history per market | REST `/funding` (hourly) | For a funding tab on market pages. |
| Leverage tiers and limits | REST `/leverage` | Already noted in our memory as public. |
| Long/short holder counts | REST `/symbol-long-short/{sym}` | We read this already for positioning. |
| 5-minute candles | REST candles or our own aggregation | For realised volatility and correlation. QFEX's REST candles take `1MIN` (our `/api/candles` route uses it), so 5-minute bars can be built from those. |
| Futures basis and roll calendar | Their `/api/venue/qfex/ref`; original source unknown | They show front-month contracts, settlements, rolls and 90-day basis. Need to find whether QFEX publishes this (refdata or docs) before building. |
| Earnings estimates, macro calendar | Probably QFEX `/calendar` plus a macro source | We already read QFEX's calendar for the events feed. Check whether it carries EPS and revenue estimates. |

## What we can build

Sizes are rough: S is under a day, M a day or two, L longer or needs new infrastructure.

### First: cheap, high value, fits pages we have

1. **Liquidations, live (S–M).**
   - Live page: a "Liquidations since you opened this page" block, with a count, longs vs shorts value, the biggest one, and a list.
   - Market pages: mark liquidation rows in the trade list.
   - Source: the `trade` feed we already read, filtered on `execution_type`. Confirm the value first.
2. **Market hours board (S).**
   - Top of Trading hours: one status card per underlying market, Open or Closed, with a countdown to the next change and the QFEX markets it covers.
   - We already know each market's session (`sessionNow`). This adds a ticking countdown.
3. **Leverage and position limits (S–M).**
   - A new "Limits" view on Markets: max leverage, largest position at 1× and at max leverage, cross or isolated margin, tiers on row expand.
   - Stat row: highest leverage, median leverage, largest limit, isolated-only count.
   - Source: `/leverage`.
4. **Funding schedule and next-funding countdown (S–M).**
   - Markets' funding view: a schedule table (the weekday hours each group funds, in local time) and a countdown to the next funding.
   - It also lets the method page show exactly which hours our APR counts.
   - Source: `/funding-schedules`.
5. **Market page additions (M).** See "Per-market page: theirs vs ours" for the full comparison.
   - History tabs: funding since listing, OI, long vs short holders, premium over 30 days.
   - A header with 24h change, 24h range, max leverage, and the session with a countdown.
   - A depth ladder (5 levels each side, USD size bars) and a bid/ask balance bar.
   - Price band: a track with the mark's position and the distance to each limit, from `minmax_price`.
   - Next-funding countdown that knows when funding is paused.
   - A contract facts row and a "Trade on QFEX" link.
   - These sit under the chart we built.
6. **Live rankings (M).** On the Live page, as paired bar lists:
   - OI added / removed since the page opened, from the 10-second all-markets feed.
   - Tightest / widest spreads, with a volume or depth floor.
   - Above / below index. We show mark vs index already; this adds the two ranked sides.
   - Volume per minute split by buy and sell, for the last 60 minutes since the page opened.

### Second: new analysis

7. **Realised volatility and correlation (M).**
   - Top markets by volume: annualised volatility from 5-minute returns, and a correlation matrix with shaded cells.
   - Useful for showing that US500 and US100 move together and that NATGAS moves with nothing.
   - Fits on Markets or a future "Risk" page. Write the formula in the footnote, as they do.
8. **Premium history per market (S–M).**
   - Hourly QFEX close vs the index over 30 days, with latest, average, highest, lowest and % of hours above.
   - Our Trading hours page has price vs index by session. This adds a per-market time series, which belongs on the market page as a history tab.
9. **Index and commodity futures basis and roll calendar (M, source first).**
   - Which future each index or commodity perp tracks, the next roll with a countdown, and the basis.
   - Matters for anyone holding over a roll.
   - Build only once we know where QFEX publishes the contract and settlement data.
10. **Earnings and macro calendar (M).**
    - Extend Events' "Next 48 hours" into a calendar: earnings with session and estimates (and actuals once reported), holidays as pills, and high-impact macro releases with actual vs forecast.
    - Mostly a matter of source coverage.
11. **Leaderboard additions (S).**
    - A return distribution (buckets) and 1D, 1W, 1M, YTD and All windows if QFEX's endpoint takes them. We already show concentration.
    - Skip "% positive" over a PnL-ranked list.
12. **Long vs short holders by market (S–M).**
    - The 20 most-held markets with long and short counts, an 8-day long-share sparkline, and the change in points.
    - Label it as positions summed per market, not unique users.

### Third: needs a collector (infrastructure)

13. **Daily liquidations, biggest trades and trade counts over time (L).**
    - These need the trade stream recorded around the clock.
    - The hourly scan can't: Vercel functions and GitHub Actions can't hold a websocket open.
    - Options:
      - a small always-on worker (Fly.io, Railway, or a Cloudflare Durable Object) that writes daily totals to Blob
      - or accept "since you opened this page" figures only
    - The worker is cheap, but it is a new moving part to run and watch.

## Where we are already ahead (keep and make more of)

- **Off-hours trading:** share by session, shared tickers vs trade.xyz, hour-of-week heatmap, weekend gap vs Monday open. perps.study has none of this.
- **Venue comparison:** QFEX share against trade.xyz and others over time, OI by venue, the execution scorecard. perps.study lists venues side by side but never compares them on the same tickers.
- **Live market page with trade.xyz beside QFEX:** candles, trade.xyz's price line, and the gap chart. perps.study's market panel is QFEX-only.
- **Correct currencies, and funding that counts funding hours.**
- **Method page** with every definition and source.
- **Events feed** of detected moves, OI and funding swings, listings and records. Their Events page is a calendar of scheduled things, not detected ones. The two would sit well together.

## Suggested order

1. Confirm `execution_type: LIQUIDATION` and the `minmax_price` channel by recording the feed for an hour (S).
2. Market hours board and funding countdowns (S): mostly data we have.
3. Live liquidations and the live rankings on the Live page (M).
4. Market page additions: price band, depth, history tabs, contract facts (M).
5. Leverage, limits and funding schedule views on Markets (M).
6. Volatility and correlation (M).
7. Decide on a trade-stream collector before any daily liquidation or trade-count history (L).
8. Futures basis and rolls once a source is found.
