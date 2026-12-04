# QFEX Monitor value review

I fetched varmonitor.xyz (JS app, so via browser fetch) and read all 9 desktop screenshots in `docs/shots`, plus `docs/PLAN.md`. I did not read `copy.ts`, `method.ts` or `snapshot.json` directly. Method content comes from the Method screenshot. I did not fetch Hyperliquid, Artemis, DefiLlama or Dune pages. Where I compare to them, it is from background knowledge.

## What varmonitor does

- **Overview:** cumulative volume, gross revenue and net profit, accounts funded, and traded volume split Crypto/TradFi. Open interest, TVL and active traders follow. "Share of on-chain OI" is the headline benchmark. Every tile has a range delta, and a 7D to All range switch is global.
- **Market Share:** a venue league table. Rows are Binance, OKX, Bybit, Hyperliquid, Lighter, Aster and others. Columns are volume, OI, "Omni as % of volume" and "Omni as % of OI".
- **Other sections:** accounts, deposits, OLP vault, financials and token.
- **Why the audience valued it:** it answers "is this protocol growing, who uses it, does it make money, how big is it next to the leader". Growth, users and revenue lead. Nothing is hidden.
- **What QFEX Monitor lacks by comparison:**
  - cumulative or growth headlines
  - any user count
  - revenue (only a "$1.24M+" low estimate)
  - volume share against competitors. Share is OI-only and tracks only 5 non-crypto venues.

## Verdict

This is a strong, honest base, and the Trading hours page is the one the QFEX team will share. Three things hold it back:

1. **The edge is not shown fairly.** trade.xyz also trades 24/7, so "off-hours share" only proves something when set against trade.xyz and Ostium.
2. **Execution is the most damaging page for QFEX and the least robust.** It shows QFEX losing on spread, cost and fee, from 3 samples of one snapshot.
3. **Growth is buried.** The best QFEX story is OI up 75% over 90 days and volume up 28% over 30 days. Both are tucked into small deltas.

Left as is, the QFEX team would share one page, not the site.

## Per-page table

| Page and widget | Question | Value | Verdict | Recommendation |
|---|---|---|---|---|
| **Overview** KPI row (overview-desktop) | How big, how fast growing? | High | Change | Lead with 30d volume, OI, cumulative volume, each with a 30d growth delta. Drop "Active markets 237" (209 are tiny US stock markets). Replace "Fees $1.24M+" with a labelled range. |
| Daily volume and OI charts | Trend? | High | Keep | Keep. Add 7-day average line. Weekday and weekend sawtooth hides the trend. |
| Volume by asset class + donut | What do people trade? | Med | Merge | Keep stacked bars only. The donut repeats the Markets header bar. |
| Top markets, volume and OI | Where is liquidity? | Med | Keep | Merge into one table with both columns. |
| Trading hours gauge | The edge | High | Keep | Move up to the second row. |
| **Market share** share tile and OI by venue | QFEX vs rivals? | High | Change | The chart is flat at the bottom because trade.xyz is 20x larger. Default to "Without trade.xyz", or index to 100 at start. |
| Share over time | Is QFEX gaining? | High | Change | Card has a dead block below the chart. Latest is 3.99% while the tile says 3.88%. Pick one definition or label the dates. |
| Shared tickers | Same ticker, which venue is deeper? | Med | Change | trade.xyz wins every row by 2x to 200x, so it is unflattering with no context. Add a "QFEX share" column and sort by QFEX share. Lead with the tickers where QFEX is close. |
| **Trading hours** heatmap | When is activity? | Med | Keep | Insight is "RTH-concentrated, weekends near-dead". That is true but dull. |
| Off-hours gauge, session breakdown | How much happens while closed? | High | Change | Add trade.xyz's same metric. Without it the 24.1% has no benchmark. |
| Off-hours by class | Which classes? | Low | Cut | Fold into the session card. |
| Open vs closed daily volume | Trend of the edge | High | Keep | Plot the off-hours share as a line. Better than the stacked bars. |
| Weekend vs Monday scatter | Is weekend price discovery good? | Med | Change | 58% direction match and r=0.61 reads as a coin flip. It is only meaningful versus trade.xyz or a futures benchmark. Put it below the fold with a plain-words headline. |
| **Execution** 4 KPI tiles | QFEX or trade.xyz? | High | Change | The headline is 1.8 vs 0.9 bps spread and 6.4 vs 2.7 bps at $100k, so QFEX looks worse. Add sample count, time and session in the tile. Say "most tickers are sampled while the reference market is closed", if true. |
| Cost by ticker dot plot | Which tickers? | High | Change | PLTR at 54.8 bps is a thin book at one moment. Cap the axis and mark it as an outlier. |
| Depth bars | Size I can trade? | High | Keep | This is the real trade-off (US100: $1.97M vs $9.07M). Pair it with OI. |
| All-tickers table | Detail | Low | Keep, collapse | Collapse by default. It is 20 rows. |
| Taker fee column | Total cost | High | Fix | QFEX shows 10.0 bps on AMD and TLT but 1.5 on GOOGL. The tier assumption is inconsistent. The trade.xyz 0.9 assumes the growth-mode discount. Both need a visible footnote. |
| **Funding** KPI tiles | Carry? | Med | Change | "Funding minus T-bill -5.56 pts" is driven by NATGAS -113.9%. Show the median and the ex-outlier average first. |
| Funding vs T-bill chart | Is carry attractive? | Med | Change | Hard to read. A single number line beats the bar and marker mix. |
| Distribution | Spread of rates | Low | Cut | Merge into the table. |
| Highest/lowest tables | Where is the carry? | Med | Keep | Filter to OI over $500K. These are mostly $300K markets. |
| **Markets** table | Everything in one place | High | Keep | Add OI share column, 7d volume change and listing date. Funding column here replaces most of the Funding page. |
| **Traders** KPIs, concentration | Who wins? | Low | Demote | All 100 are profitable (selection bias). One account is 64% of profit. A skeptic reads "whale gaming" or "no retail PnL". |
| Leaderboard | Names | Low | Keep, last | Fine for QFEX team and community. Useless for decisions. |
| **Calendar** | What is next? | Med | Change | The 17 earnings rows with QFEX volume and OI are good. The 39 economic rows are noise. Cut to FOMC, CPI, NFP, central banks. |
| **Method** | Trust | High | Keep | Excellent. Keep last, and link it from each page header. |

## Missing metrics, ranked

| # | Metric | Value | Public API likely? |
|---|---|---|---|
| 1 | **QFEX vs trade.xyz volume**, daily, with share over time | High | Yes. Hyperliquid per-asset day volume plus the QFEX API. DefiLlama history likely. |
| 2 | **Growth rates**: WoW, MoM for volume, OI, markets and fees | High | Yes, computed from existing data. |
| 3 | **Off-hours share for trade.xyz** (and Ostium if possible) | High | Yes, if hourly candles come from Hyperliquid. |
| 4 | **Spread and depth while the reference is closed vs open**, as a time series | High | Only by sampling. Run the order-book sampler hourly and store it. |
| 5 | **Active traders and new accounts** | High | Probably not. The leaderboard is the only user data. Ask QFEX, or count unique leaderboard accounts as a floor. |
| 6 | **Revenue** | High | Only as an estimate (fee schedule x volume). You have it. Present it with a range and put it on Overview as a headline. |
| 7 | **New listings timeline**, market count over time | Med | Yes, from first-candle dates. |
| 8 | **Per-market OI and funding history** | Med | No. Method says it is not available. Snapshot daily from now on and show it from week 2. |
| 9 | **OI concentration**: top-10 share, long-tail count | Med | Yes. Shows that 209 US stocks are mostly under $1M OI. |
| 10 | **Price tracking vs reference** (mark vs last close or open), plus QFEX vs trade.xyz price gap | Med | Yes for US stocks via hourly candles. Useful for arbitrage. |
| 11 | **Liquidations** | Med | Unlikely public. |
| 12 | **Cumulative volume milestone** ($35.6B) | Med | Yes, you have it. It is just buried. |

## Cut or merge

- **Overview donut, off-hours by class, funding distribution:** cut or merge. Each repeats the content next to it.
- **Funding page:** fold into Markets as a Funding tab. It has no standalone decision.
- **Market share and Execution:** merge into one "Compare" page. They answer one question, QFEX vs trade.xyz, and both traders and analysts want them together.
- **Calendar:** fold into Overview or Markets as a "This week" card.
- **Traders:** keep as a page, but last in the nav.

## Recommended page order

1. **Overview**
2. **Around the clock** (Trading hours). Move to second, since it is the unique asset.
3. **Compare** (Market share + Execution)
4. **Markets** (with funding and an upcoming-events card)
5. **Traders**
6. **Method**

That is 6 pages instead of 9.

## Widget order per page

- **Overview:**
  1. Headline row: 30d volume, OI, cumulative volume, est. revenue, each with a 30d growth delta.
  2. Daily volume and OI charts.
  3. Off-hours share tile (24.1%) as a call-out linking to Around the clock.
  4. Asset class stacked bars.
  5. Top markets table.
  6. This week: earnings with QFEX volume and OI.
- **Around the clock:**
  1. Off-hours share, QFEX vs trade.xyz.
  2. Daily volume open vs closed as a share trend.
  3. Session breakdown.
  4. Hour-of-week heatmap.
  5. Weekend vs Monday scatter, last.
- **Compare:**
  1. Share and growth tiles. Headline is "QFEX volume share is X% and rising".
  2. OI and volume share over time, indexed.
  3. Venue league table, varmonitor-style (volume, OI, 30d growth).
  4. Shared tickers, sorted by QFEX share.
  5. Execution tiles, with sample context.
  6. Depth first, then cost by ticker.
  7. Detail table, collapsed.
- **Markets:**
  1. Table with funding.
  2. Funding summary: median first, then a top/bottom list filtered by OI.
  3. Upcoming earnings.
- **Traders:** concentration and PnL chart, then the leaderboard. Rename the page "Leaderboard" and add a line about selection bias.
- **Method:** unchanged.

## Fairness fixes before sharing

- Add sample time, session and count to every Execution headline. "Median cost" over 3 samples taken at 02:58 UTC, when most reference markets are closed, flatters neither venue.
- Reconcile 3.88% and 3.99%.
- Say once on Overview that the weekday/weekend sawtooth is expected, because reference markets are closed.
