## Re-check of the 8 problems and the new figures

I recomputed everything from the 07:41:30 UTC snapshot and from fresh API reads around 07:55. Nothing was written in the repo. Five of the 8 problems are fixed, 3 are partly fixed, and I found 4 new or remaining issues.

| Item | Verdict | Evidence |
|---|---|---|
| 1. Weekend stats | Partly fixed | See the weekend rows below. |
| 2. Funding over funding hours | Fixed | Schedule hours match `/funding-schedules` for all 237 markets. |
| 3. Depth capped at 20 levels | Partly fixed | See the depth rows below. |
| 4. Traders copy | Fixed | See the traders rows below. |
| 5. Fee basis | Fixed | `execution.ts:15-21`, Method and the sample data all agree. |
| 6. Calendar | Partly fixed | Stale flag and filter added, but the filter is wrong. Details in the table and ranked list below. |
| 7. Sessions | Fixed, with a small residual | Details in the table below. |
| 8. Fee range | Not fixed (left as is) | The tile reads $1.2–13M and Method states the tier 1 and tier 5 assumptions. Whether QFEX counts ETFs as single stocks is still unverified. |

| Item | Verdict | Evidence |
|---|---|---|
| Funding: OI-weighted average | Correct | -2.99% in the snapshot. Recomputed from the markets: -2.99%. Using live rates × funding hours at 07:55: -2.99%. |
| Funding: zero bucket and counts | Correct | The 8 buckets are 10/5/57/108/47/7/1/2 and sum to 237. 107 of the 108 zero-bucket markets have a rate of exactly 0 (SOFTBANK is -1e-5 and rounds to 0). |
| Funding: longs-pay tile | Correct | 57 = 47+7+1+2, the bars above zero. |
| Funding: paused markets | Correct | 8 markets are paused (the KR, JP, SE and CN stocks). All 8 are shown at their last running rate and the footnote says so. |
| Weekend: hit rate, correlation, slope | Correct | 55.9%, 0.579 and 1.646 recomputed from the 284 points. |
| Weekend: leave-one-weekend-out | Correct | Hit rate 50.9% to 60.2%, correlation 0.23 to 0.66. 12 weekends, 25 markets, 8 of 12 above 50%. The worst weekend is 9.5% (16 Oct). |
| Weekend: pre-IPO exclusion | Correct | OPENAI and ANTHROPIC are excluded through `hasReferenceMarket`. |
| Weekend: slope headline | Misleading | The leave-one-out slope range is 0.59 to 1.89. 1.65 is the 20 Nov weekend (US100 up 6.4% Monday). Without it the slope is 0.59. |
| Off-hours share, QFEX top 38 | Correct | I get 24.01% ($2.166B of $9.021B), with the same session split and class shares (`us` 35.4%, index 15.4%, commodity 11.7%). |
| Off-hours share, shared tickers | Correct | I reproduce 17.62% for QFEX and 36.34% for trade.xyz exactly, on the 29 tickers over 6 Nov to 3 Dec, using the same 5-minute split and QFEX refdata hours. The trailing 7-day line (latest 18.5%, high 27.0%, low 12.3%) also matches. |
| Off-hours: trade.xyz dollar volume | Acceptable | Base volume × close is within 1–2% of Hyperliquid's own `dayNtlVlm` on NVDA, US100, US500 and TLT. |
| Off-hours: like for like | Mostly | See the shared-ticker note below. |
| Session boundary split | Fixed, small bias | Bias against the 09:30 boundary is mostly removed. The uniform 5-minute split still puts 50% of the 09:00 ET hour in extended hours. In the 1-minute candles only 33% of that hour's volume comes before 09:30 (5 stocks, 23 Nov to 3 Dec). The remaining overstatement is about 0.2–0.3 pt. |
| Execution: depth | Partly fixed | `execution.ts:75` re-reads coarser Hyperliquid books when the default 20 levels stop short of 10 bps, and sets the lower-bound flag. US100 on trade.xyz is now $14.9M and unflagged, consistent with my probe. |
| Execution: book cost and tallies | Correct | Spread medians are 2.1 (QFEX) and 0.645 (trade.xyz) bps. Medians of $10k cost are 1.41 and 1.31, and of $100k cost 6.26 and 3.70. "Cheaper on QFEX" is 4 of 10 at $10k and 3 of 10 at $100k on book cost. With fees it is 0 of 10 and 1 of 10. |
| Execution: fresh re-reads at 07:55 | Consistent | Spreads match the snapshot where books are stable (US500 0.14, US100 0.37, TLT 2.5, SNDK 1.05). Costs on thin books move run to run. |
| Execution: sample context | True | Reads ended 07:41:58 UTC (02:41 ET Friday). The 5 stock and ETF names were in the overnight session and the 5 CME-hours names were open, so 50% closed is correct. |
| Execution: fee basis | Correct | Base tier on both sides: 10 and 5 bps on QFEX, 0.9 bps on trade.xyz (docs confirm 0.0090% in growth mode). |
| Traders | Fixed | The return hint is now "the return QFEX reports". The profitable-accounts tile is removed. The page states "profitable accounts only". Sums recomputed: $7,691,469 and $221.4M. Top 5 = 87%, top account = 78.0%, median = $7.29K. |
| Fees | Correct | 30-day low $1,244,660 and high $12,919,846 reproduce from `classDaily`. The +21.4% growth is on the midpoint of the range (+20.4% on the low end alone). |
| Calendar: stale flag | Fixed | "QFEX last synced economic releases on 29 Nov 2026" is shown under This week, and `calendarMeta.stale` is true. |
| Calendar: high-impact filter | Wrong | See ranked item 1 below. |

On the shared-ticker figure, the pooled shares weight each venue by its own volume: trade.xyz is dominated by US100, NVDA and US500 (54% of its volume). The gap holds under any weighting:
- 26 of 29 tickers have a higher share on trade.xyz.
- The unweighted per-ticker mean is 15.7% against 47.2%.
- trade.xyz at QFEX's weights is 32.1%.
- Index and commodity tickers are equal (11.1% against 11.9%).
- The whole gap is in stocks and ETFs (25.9% against 57.6%).

## Still wrong, ranked

1. **Calendar filter and its label disagree.** `build.ts` has `KEY_EVENT` at about line 539.
   - The regex keeps CPI prints from any country (China, Denmark, Canada, UK, Japan) and drops central-bank decisions named differently.
   - Dropped now: SNB Policy Rate (10 Dec, inside "This week"), Riksbank Repo Rate (16 Dec), UK Bank Rate (17 Dec) and BoJ Policy Rate (18 Dec).
   - The Method text says "US jobs, inflation and Fed decisions plus other central banks' rate decisions", which is false in both directions.
   - Fix: match `Policy Rate|Repo Rate|Bank Rate|Deposit Facility|Overnight Rate|Target Rate|Interest Rate` and `ECB|BoE|BoJ|SNB|Riksbank` for rate decisions, restrict inflation to US or drop foreign CPI, then update `method.ts`. `this-week.tsx:26` already filters again, so the data layer should not drop first.
2. **Weekend slope and correlation lack the Nov 20 caveat.** The `weekend.ts` headline slope 1.65 has no leave-one-out range (the range is 0.59 to 1.89).
   - Monday is measured from Friday's close, so it contains the weekend move and the slope and correlation are partly mechanical.
   - Weekend move against the Sunday-to-Monday residual: 0.26 over all weekends, -0.16 without 20 Nov.
   - Fix: add a slope range to `leaveOneOut` and show it, or show the residual correlation.
3. **Method "Sessions" paragraph is stale.** It still says state "at the start of each hourly candle", while the code and the Off-hours paragraph split into 5-minute slices. Fix it in `method.ts`.
4. **Zero bucket label.** "Exactly 0%" hides one market that rounds to zero (SOFTBANK, -1e-5). Say "0.00% after rounding", or compare the unrounded rate. Low priority.
5. **Depth lower-bound flags and aggregated books.**
   - The flag can come from a rate-limited (429) re-read (`fetchWideL2` swallows errors), not only from a short book. xyz US500 showed "≥ $17.7M", although a manual nSigFigs=4 read reaches 26 bps.
   - Aggregated-book prices are bucketed (1 point on SP500, which is about 1.4 bps), so "within 10 bps" can be off by one bucket.
   - Fix: retry, and say "approximate" in the method text.
6. **Smaller leftovers.**
   - FCEL still shows "Post-market" with a 13:00Z time (upstream inconsistency).
   - "1 second apart" is the minimum gap. The re-reads can add several seconds per round.
   - The uniform 5-minute split leaves a residual 0.2–0.3 pt overstatement, because the QFEX API serves 1MIN candles that would remove it for the boundary hour.

## Could not verify

- Whether QFEX counts ETFs (TLT, IBIT and similar) as single stocks for fees.
- Earnings dates against company announcements.
- The live Vercel refresh (out of scope, as instructed).
