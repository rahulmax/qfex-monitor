Of your 8 earlier problems, 4 are fixed, 3 are partly fixed and 1 I couldn't re-check. I also found two new problems, and one of them breaks the headline QFEX-vs-trade.xyz volume share. I used fresh pulls at 07:52–08:00 UTC, with the repo read-only and my own scripts in `/private/tmp/claude-501/s/292911325060/scratchpad/verify-core/v2/`.

## Earlier problems

| # | Item | Verdict | Evidence |
|---|---|---|---|
| 1 | Ostium two-sided | fixed | `share.ts` halves both the headline and the history (factor 0.5). The headline shows $3.61M, which is half of DefiLlama's 7.22M. It matches the averaging used for Variational, and the Method page says so. |
| 2 | Lighter counted crypto | partly fixed | New `lighter.ts` classifies per market, and `open_interest_usd` is exactly 2x OI times price, so halving is correct. Non-crypto is $118.5M (I get $118.0M). **But it reads Lighter mainnet (`mainnet.zklighter.elliot.ai`), not the Robinhood-chain instance the site tracked before.** See new problem A. |
| 3 | 10x candle discrepancy | partly fixed | Disclosed on the Method page (fees entry): "totals use the series". The code now divides the excess by 10 when it exceeds the day's volume. Cumulative volume is $35.600B. My model, with the excess scaled to the series on all 10x days, gives $35.717B. The site still over-subtracts $117.5M on 10x days (0.33%), because the /10 rule fires only on the 5 days where excess exceeds volume. Which source is right remains unknown. |
| 4 | OI deltas mixed sources | partly fixed | Now series to series: 189.60M latest close vs 153.05M on 11-26 and 151.60M on 11-03. That gives +23.9% and +25.1%, and I reproduce both. The off-by-one is gone. **The KPI still shows live $182M beside the series delta.** 182.4 over 151.6 is +20.3%, so the number doesn't follow from what's shown. The 30d delta still depends on one day: the baseline 11-04 would give +10.0%. |
| 5 | Non-USD prices | fixed | Markets shows SAMSUNG $143.78 and SKHYNIX $953.09 in USD, and the snapshot carries `localPrice`. |
| 6 | Variational definition | not fixed | Still the average of long and short. Non-crypto long is $199M, short is $127M, average is $163M. Using the long side, Variational ($199M) would pass QFEX ($182M). |
| 7 | Live site serving the fallback | unverifiable | You said not to use Vercel. |
| 8 | Smaller points | mostly fixed | The 4.13% vs 3.96% share is now explained on the page. History stops at the same day (12-03) for every venue. "4 asset classes" is gone. Still open: $182M live vs $190M day-close shown on one page, and "Indices" still holds leveraged ETFs. |

## New figures

| Figure | Site | Mine | Verdict |
|---|---|---|---|
| Headline OI share | 3.96% | 3.959% (182.39M of 4,606.9M) | correct |
| History share (3 Dec) | 4.13% | 4.127% | correct |
| QFEX ÷ venue (xyz 0.04x, Variational 1.11x, Lighter 1.54x, Ostium 50x) | as shown | same | correct |
| Venue 30d OI change: xyz +2.3%, Ostium −21.2% | as shown | +2.3%, −21.2% | correct |
| **QFEX share of QFEX+trade.xyz volume: 7d / 30d / previous 30d** | **11.5% / 9.7% / 11.0%** | **10.0% / 9.1% / 10.9%** | **wrong** |
| trade.xyz daily volume, 12-03 | $5.07B | $5.85B (base volume x close) | wrong |
| Volume +28.1% (30d); fees +21.4% | | 28.1%, 21.37% | correct |
| OI +23.9% (7d), +25.1% (30d) | | same (series) | correct |
| Active markets +0.9% (7d), +2.2% (30d) | | 235→237, 232→237 | correct |
| Listing dates (`firstTraded`) | | 0 mismatches over 237 markets | correct |
| Listing series | 246 on 12-03 | 246 | correct, but see the note below the tables |
| Top-10 OI share | 27.99% (the report said 28.1%) | 27.99% | correct |
| Markets under $1M OI | 202 (the report said 203) | 202 | correct |
| Per-market OI share | | sums to 100%; GOLD 4.51% | correct |
| Per-market 7d volume change | | 6 of 237 differ by 0.2–0.6 pts (FX rounding) | correct |
| Lighter non-crypto | $118.5M | $118.0M, mainnet only | correct for that instance |
| Ostium halved | $3.61M | $3.61M | correct |
| Asset mix | sums to 100.0 | 65.9 / 14.4 / 19.7 | correct |

Note: the `listings` series counts every market that has ever traded (246), not active markets (237). No page uses it yet.

## Still wrong, ranked

**A. The Lighter venue is the wrong, or only half, of Lighter.**
- `src/data/sources/lighter.ts` reads the mainnet order book.
- The Robinhood-chain instance (`api.rh.lighter.xyz`, DefiLlama's `lighter-robinhood-perps`) is a separate book. By the site's own symbol list it holds about $112.6M non-crypto (SPY $32M, QQQ $22M) and $28M crypto.
- Counting both instances, Lighter's non-crypto OI is about $231M, above QFEX's $182M. "Rank 2 of 5" would become 3, and the headline share would fall to about 3.8%.
- USO, SLV, SGOV and USAR on the Robinhood book are also missing from the `NON_CRYPTO` set.
- Fix: decide whether "Lighter" means mainnet, Robinhood chain or both. Then say so in the venue name and on the Method page, and add the missing symbols.

**B. The trade.xyz volume series silently drops markets.**
- `buildXyzVolume` in `src/data/sections/share.ts:~70` calls `poolSettled(xyz, 8, …)`. Hyperliquid answers 429 to 19 of 128 candle requests at concurrency 8, and I reproduced exactly 109 successes. The retries (2, at 400 ms and 800 ms) are too short.
- The failed markets include ANT, which had $758M of volume on 12-03, plus SKHY, STRC, AMAT, IREN, TQQQ and PANW. Recent days are understated by 15–24%.
- QFEX's share is overstated, by 1.5 points for 7d and 0.6 for 30d. The previous-30-day share is right (10.96% vs my 10.93%), so the "declining share" trend is distorted.
- The hint `{n} of its markets` reads "all 109", but trade.xyz has 128 live markets.
- Fix: lower concurrency to 2–3 and retry with backoff. Return null if any market fails, instead of publishing a partial total. Take n from the real market count.

**C. The 10x correction is incomplete** (`src/data/build.ts:163-170`). Scale the candle-based excess by series ÷ candle volume on every day where the ratio is about 10, not only when excess ≥ volume. The effect is $117.5M on cumulative volume. The Method page mentions the discrepancy only inside the fees entry; put it under "Volume".

**D. The OI KPI mixes a live value with a series delta.** `src/app/(overview)/page.tsx:43` and `src/app/compare/page.tsx:88` show live $182M with the series-based +25.1%. Either add a hint ("change in day-end close, 3 Dec vs 3 Nov") or show the latest close beside the delta. Also flag the 30d delta's sensitivity to the 11-03 to 11-04 jump.

**E. The venue rank depends on definitions.** Variational's long side ($199M) beats QFEX, and Lighter is incomplete (A). Qualify "rank 2" on the page, or state the basis next to it.

**F. Percent changes on near-zero bases are misleading.** TAIEX shows +6,920% and YUBICO +1,666% as the 7-day volume change. Hide the change below a volume floor.

## Not checked

The live site's update status, Ostium's market list (crypto content), and the execution, weekend and funding pages.
