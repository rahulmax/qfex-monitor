This is the audit of the derived analytics. I changed nothing in the repo; scratch files are in `/private/tmp/claude-501/s/292911325060/scratchpad/verify-derived/`. The live site is serving the committed snapshot (asOf 2026-12-04 02:58 UTC), so I checked the snapshot, the code and fresh API reads.

## Checks

| Page / metric | Site value | My value / finding | Verdict | Note |
|---|---|---|---|---|
| Sessions: reference hours | from QFEX `/refdata` `market_hours`, DST-aware via Intl | Matches refdata. US stocks 04:00–09:30–16:00–20:00 ET. Index and commodity futures use Chicago hours with a 16:00–17:00 CT break and Sunday 17:00 CT open. Gold and silver use ET hours. KR, JP, CN, SE use their own zones, FX has no calendar | correct | Refdata gives KOSPI, NIKKEI, HSI and TAIEX US-ETF hours (America/New_York). The site inherits that. |
| Off-hours share | 24% (24.14%) | Reproduced exactly (24.14%) | correct, with bias | The 09:00 ET hour is classed by its start, so the heavy 09:30–10:00 half counts as extended. Classing by hour midpoint gives 22.7%, so the claim is about 1.5 pts high. The CME daily break counts as closed, which is defensible. |
| Off-hours: other biases | – | OPENAI and ANTHROPIC are 24/7 (tz UTC, always "open") and sit in the `us` class. Without them the share is 24.8% and `us` is 36.9% instead of 35.0%. Early closes (Nov 27, 13:00) are not handled. The top 40 contains no non-US stock, so foreign-hours logic is not exercised by the headline. NATGAS Monday `close` session maps to `extended` (0.18 pt). | questionable | Minor |
| Heatmap | avg per NY hour-of-week | Recomputed from raw candles. Max relative diff 6e-7. The 28-day window gives exactly 4 occurrences of each cell, so there is no partial-week bias. Cells sum ×4 to the session total. | correct | Thanksgiving Thursday pulls Thursday's average down. |
| Weekend: Friday close | 16:00 ET close | The 15:00 candle's close is the 16:00 price. NVDA Nov 20 week: 125.92 → 134.51 gives 6.82%, matching. Sunday uses the 17:00 candle close, i.e. 18:00 ET, which the method page states correctly. | correct | The lead's brief said "Sunday 17:00". |
| Weekend: correlation | 0.61 | 0.613 recomputed | correct, but misleading | See problem 1. |
| Weekend: hit rate | 58.0% (141 of 243) | 58.0% recomputed | correct, not significant | Without the Nov 20 week: 53.2%. Naive 95% CI is 52–64%. Effective n is about 12 weekends. |
| Weekend: median gap | 1.32 / 1.325 | 1.325 | correct | The gap is a baseline problem: median \|Monday move\| is 1.56, so the weekend price removes little. |
| Execution: sample reproduction | e.g. QFEX US500 spread 0.14, cost $10k 0.82 | Fresh reads: spread 0.14, book cost 0.19, plus the 0.6 bps fee gives 0.79. TLT 2.5, CL 1.19 and NATGAS 1.37 match. | correct | xyz and thin names move a lot between reads. SNDK QFEX spread was 8.09 at 21:58 ET and 1.05 at 01:05 ET. |
| Execution: slippage math | VWAP vs mid, buy side | Correct. Hyperliquid size is in base units, so px × sz is dollars, and both venues are walked the same way. | correct | |
| Execution: depth within 10 bps | e.g. US500 xyz $5.76M | Both venues return only 20 levels per side. The xyz US500 20 levels span about 3 bps, so the true depth within 10 bps is larger (a coarse nSigFigs=4 probe gave $18.6M against $6.6M). | wrong (understated) | Hits dense-tick books, which is xyz. |
| Execution: $100k cost | PLTR xyz null | The null is the 20-level cap, not a thin market. xyz shows a PLTR depth of about $100k within 10 bps, and the walk then runs out of levels. | questionable | The pair drops out of the "2 of 9" count. |
| Execution: xyz fee | 0.9 bps | trade.xyz docs list growth-mode tier 0 taker as 0.0090% = 0.9 bps. Standard (non-growth) is 9 bps. 12 of 152 xyz markets are not in growth mode (GOLD, MSTR and others), none of them in the 10 compared. | correct | The "unconfirmed" note in PROGRESS can be dropped. |
| Execution: QFEX fee | 1.5 / 0.6 bps on the listed products, else 10 / 5 | Tier table matches docs.qfex.com/qfex/fees.md. The lowest tier for life applies only to users who had deposited by 24 Aug 2026. | questionable | The basis is inconsistent. QFEX gets a best-case tier on 4 of the 10 tickers and the worst case on 6, while xyz gets the base tier. |
| "Cheaper on QFEX 3 of 10" | 3/10 at $10k, 2/9 at $100k | Reproduced (book basis). With fees: 2/10 and 1/9. | correct, fragile | One 3-read burst, one time of day (21:58 ET), 10 names. |
| Funding APR | rate × 24 × 365 | The interval is 60 min on all 237 markets, so the interval factor is right. But funding accrues only in `/funding-schedules` hours (115–123 of 168 hours for 299 of the 338 listed symbols, active or not). Historic data shows a flat 0 all weekend for SNDK. | wrong (overstated about 1.4×) | See problem 2. |
| Funding: OI-weighted average | −1.23% | Recomputed exactly. Adjusted for funding hours: −0.89%. A live read at 06:05 UTC gave −5.1%. | correct, noisy | It is one instantaneous rate, not an average. |
| Funding: buckets | 8/10/52/149/13/1/4 | Match | correct | 94–97 of 237 rates are genuinely 0, not nulls. |
| Funding vs T-bill | 4.33% | FRED DGS3MO 2026-12-02 = 4.33 | correct | A point-in-time comparison. The weekend zero and clamp noise make the gap swing. |
| Fees tile | $1.24M+ (high $12.9M) | Both reproduced to the dollar from `classDaily` (1.0 and 10.4 bps average). Rates match the QFEX tier table. | correct | Whether ETFs (TLT, IBIT, EWZ, RSP, IGV) count as "single stocks" is unverifiable. |
| Fees: range | 10× | The low end assumes everyone is at tier 1, the high end everyone at tier 5. | questionable | Honest as bounds, weak as information. |
| Traders | sums | $4,545,756 and $178.9M recomputed. Rank order is correct. | correct | |
| Traders: return hint | "Profit and loss ÷ starting equity" | 58 of 100 rows disagree with pnl ÷ start (slov 98.9% vs 57.4%; trader99610 288% vs 67%). | wrong copy | |
| Traders: profitable | 100 of 100 | All rows are positive, so the figure is selection, not a result. | misleading | |
| Calendar: earnings | 17 | Match the API (the rest have no active market). Dates are correct. FCEL is labelled post-market but carries a 13:00Z time (upstream inconsistency). | correct, one upstream flaw | Dates are future-dated (today is 4 Dec 2026) and I could not check them against company IR. |
| Calendar: economic | "high-impact" | The impact filter only applies at 40 or more events (`build.ts:391`). The API now returns 39, of which 5 are medium. The feed is flagged `stale: true` (fetched 29 Nov). Neither point is shown on the page. | questionable | FOMC 9 Dec 19:00Z and NFP 4 Dec 13:30Z are right. |

## Problems, ranked

1. **Weekend correlation and hit rate overstate the signal** (`weekend.ts:46-48, 60-70`).
   - Monday's move is measured from Friday's close, so it contains the weekend move. The correlation is partly mechanical.
   - One week (Nov 20, with US100 up 6.4% on Monday) drives it. Without that week, correlation falls from 0.61 to 0.31, hit rate from 58% to 53%, and the Spearman rank correlation from 0.32 to 0.16.
   - The weekend move against the Sunday-to-Monday residual correlates at 0.29, and −0.09 without Nov 20.
   - The 284 points are 12 weekends of 25 names that move together. Fix: show Sun 18:00 → Mon 10:00 as the target, cluster by week, and state that n is about 12. The sample also includes OPENAI, ANTHROPIC and ETFs, which are not US stocks.
2. **Funding APR annualisation ignores funding hours** (`build.ts:210`). Equity and index funding is paused outside the schedule. Annualise as `rate × weekly_funding_hours × 52.18`, using `/funding-schedules`. A weekend build would also show about 0 for every equity market, so snapshot timing matters.
3. **Depth within 10 bps is capped at 20 levels per venue** (`execution.ts:48-53`, `hyperliquid.ts:fetchL2`). It understates xyz and turns a thin tail into a null. Label it as a lower bound, or compute only where the 20 levels span at least 10 bps and drop the rest.
4. **Traders copy**
   - `copy.ts:459`: the return hint is wrong. `return_percent` is the API's own figure and is not pnl ÷ start, because of deposits and withdrawals.
   - `copy.ts:434`: "losses are under-represented" should say there are none. The 100 of 100 profitable tile is a selection artifact, so drop it or caveat it.
5. **Fee basis is inconsistent** (`execution.ts:14-24`). QFEX is lowest tier on listed products and base tier elsewhere, but the lifetime tier is only for pre-24 Aug depositors. xyz is base tier. Say so beside the "3 of 10" count, or add a base-tier QFEX column.
6. **Calendar**
   - Surface the stale flag.
   - Make the impact filter explicit (`impact === 'high'`) instead of depending on the 40-event threshold.
   - Check `release_session` against the `at` time for FCEL-type conflicts.
7. **Sessions**
   - Classify an hour by its midpoint or split it at 09:30. This lowers the 24% to about 23%.
   - Treat the always-open pre-IPO markets as "no reference market" and exclude them.
   - Add early closes.
8. **Fee range**: say which accounts sit at which tier, or show a mid estimate. Confirm how QFEX classes ETFs.

## Could not verify

- Whether QFEX's ETFs are charged as single stocks or indices.
- Calendar earnings dates against company announcements.
- Whether `sort=absolute` on the leaderboard means top by profit only (it behaves that way).
- The live ISR refresh, because the site still serves the 02:58 UTC snapshot.
- The 10× candle-volume days from April to July. That belongs to the other agent.
