The headline numbers on `/`, `/markets` and `/share` hold up against a fresh pull of the sources. The real problems are definitional (Ostium, Lighter, Variational), one mislabelled price column, and a deployment that isn't live-updating.

My check was an independent Python script on fresh API data, with 338 daily candle series and 4 hourly checks, all kept in the scratchpad. "Now" below means 06:00–06:10 UTC, about 3h after asOf. Drift is expected on everything that is a live reading.

| Page / metric | Site | My value | Verdict | Note |
|---|---|---|---|---|
| Vol 24h | $519.2M | $515.9M | drift | -0.6% |
| Open interest (one-sided) | $184.33M | $181.4M | drift | Contracts' `open_interest_usd` sums to exactly 2x `long_open_interest_usd`. |
| Active markets | 237 | 237 | correct | Same set as refdata ACTIVE. |
| Class split, 24h (us/index/commodity/world) | $339.5M / $94.3M / $85.4M / $25k | $336.2M / $93.8M / $85.9M / $25k | drift | Counts 209/13/7/8 match. |
| Volume 7d, and previous 7d | $2.627B, $2.671B | $2.627B, $2.671B | correct | Equals candles at today's FX to under $1. |
| Volume 30d, and previous 30d | $12.375B, $9.662B | $12.375B, $9.662B | correct | The deltas (-1.6%, +28.1%) are right. |
| Class mix, 30d | 57.5 / 23.8 / 18.7 / 0.01% | same | correct | The donut's 0-digit rounding reads 58+24+19 = 101%. |
| Volume since launch | $35.64B | $35.28B (series) or $46.5B (candles) | unverifiable | See problem 3. |
| Launch date | 26 Feb | first volume that day is $494 | correct, but trivial | Real trading starts 27 Feb ($978k). The series starts 25 Feb. |
| OI 7d ago / 30d ago | $151.4M / $172.2M | same series rows | correct, with caveats | See problem 4. |
| Turnover | 2.30x | 2.300 (mean of daily ratios); 2.36 (ratio of sums) | correct | |
| Per-market price, volume, OI, max leverage | 237 rows | all match within drift | correct | Differences are market moves; `last_price` vs `index_price` has a median gap of 0.04%. |
| Per-market 24h change | `price_change_24h` | NVDA -5.25% vs -5.3% from hourly candles | correct | |
| Funding APR | rate x 24 x 365 | spot-checked, intervals are all 60 min | correct | Hourly rate noise is not drift. |
| Top 6 by volume and OI | | same lists | correct | |
| Share: xyz OI | $4.26B | $4.14B (Hyperliquid), $4.18B (DefiLlama) | drift | OI = openInterest x markPx, one-sided. 24 delisted are excluded. |
| Share: Variational | $149.9M | $143.9M | drift | Classifier reproduced: 171 listings, volume matches. |
| Share: Lighter RH | $150.1M | $142.8M (DefiLlama), $141.2M (own API) | drift | One-sided, but see problem 2. |
| Share: Ostium | $7.22M | $7.22M | correct as sourced | Two-sided by construction (problem 1). |
| Share: QFEX | 3.88% | 3.88% | correct | With the sources as defined. |
| Overlap table | 84 matched, top 15 | same 84 and same top 15 | correct | NIKKEI correctly rejected (price ratio 0.002). |

**Ranked problems**

1. **Ostium open interest is two-sided but treated as one-sided.** The current DefiLlama adapter (`dexs/ostium/index.ts`) sums long and short ("OI = oi_long + oi_short"). The site halves QFEX and trade.xyz but not Ostium, so Ostium is about 2x overstated against the page's "one-sided" claim. The dollar effect is small (about $3.6M). Fix: halve it, or drop the "one-sided" wording for that venue. I could not reach Ostium's own API to check whether it also lists crypto, so `rwaOnly: true` for Ostium is unverified.

2. **Lighter Robinhood is not non-crypto only.** `share.ts` sets `rwaOnly: true` for Lighter and takes the whole DefiLlama figure. Lighter's own `/orderBookDetails` lists BTC, ETH, HYPE, SOL, ZEC, XRP and others. That is about $27M of $141M (19%) crypto. This contradicts "non-crypto markets only" on `/share` and the method page's "venues that do not separate non-crypto markets are excluded". Fix: classify per market from Lighter's API, as Variational is done, or label it "includes crypto".

3. **Cumulative volume rests on an unresolved 10x discrepancy.** Candle volume is exactly 10.000x the daily series on 66 of the 100 days from 2026-04-16 to 2026-07-24, and exactly 1.0x on 31 of them. Such an exact factor looks like a unit bug on one side, not noise.
   - Hourly candles agree with daily candles, and the hourly series sums to the daily series, so I could not tell which side is wrong. DefiLlama's volume endpoint is paywalled.
   - If candles are right, "Volume since launch" is about $46.5B, not $35.6B (+30%).
   - Separately, `build.ts:~133` subtracts the local-currency excess only if it is smaller than the day's volume. On 5 days it is not (06-12, 06-16, 06-18, 07-03, 07-06), so the raw inflated series is kept: $358M of raw excess left in, probably about $100M too much. This affects cumulative volume only, not 7d or 30d.
   - Fix: disclose the discrepancy on the Method page, and ask QFEX which source is right.

4. **The open-interest deltas mix two sources.** The headline comes from `/md/contracts`. The 7d and 30d baselines come from the daily series scaled by 0.97.
   - At the same moment the series runs 3.4% above contracts (387.8M vs 374.9M two-sided, unconverted). That 3.4% is unexplained; inactive markets are my guess, unverified. This understates growth by roughly 4 points.
   - The "7 days earlier" figure is the close of 11-27, which is 6.1 days back. The "30 days earlier" figure is the close of 11-04, which is 29.1 days back. The nearest alternatives (11-26 and 11-03) are equally far in the other direction, so the labels are acceptable.
   - The 30d delta swings from +7.0% to +21.6% on the choice of day, because OI jumped $20M between 11-03 and 11-04. Flag it or smooth it.
   - The series' daily value for 12-03 is 391.06M, while the 23:00 hour reads 394.14M. "UTC day close" is only approximate.

5. **Markets page: non-USD prices read as local currency.** `price(m.price, m.quote)` in `markets-table.tsx:59` omits the "$" for non-USD quotes, and the row carries a "KRW" tag. The value is already USD (SAMSUNG-KRW shows 150.27, but the real price is 189,320 KRW, about $143 now). That makes 8 rows mislabelled. Fix: always format as USD, or show the local price.

6. **Variational's open interest is a definitional choice that decides the rank.** Long side is $180M, short side is $108M, and the site uses the $144–150M average. If you used the long side and counted the tokenized-gold listings XAUT and PAXG (about $14M, excluded as crypto by name), Variational would pass QFEX and QFEX's "rank 2 of 5" would become 3. The name classifier is otherwise sound.

7. **The live site is not live-updating.** `asOf` on the site is identical to the committed `data/snapshot.json` to the millisecond, and the page was regenerated 15 minutes ago at 06:10 UTC. So the Vercel live build is probably failing or timing out and serving the fallback. The page says "updates every hour". Check the Vercel logs for "[snapshot] live build failed".

8. **Smaller points a sceptic would raise.**
   - The Overview shows OI as $184M and, in the chart card, $190M (day-close value). Both are labelled, but it reads as two values.
   - The share-over-time chart excludes Variational (no history), so its latest value is 3.99% against the headline 3.88%.
   - The latest Ostium value is 12-03 while Lighter is the partial 12-04.
   - "4 asset classes" is the site's own split (US stocks vs world stocks). QFEX has 3 active categories.
   - The "index" class includes leveraged ETFs (SOXL, SOXS, BITU, UVXY).
   - DefiLlama shows QFEX OI at $193.4M for 12-03 against the site's $189.6M.
   - QFEX's side counts crypto-linked tickers (IBIT, COIN, MSTR) as non-crypto, while the Variational filter does not.

**Not verified:** the fee schedule, sessions, execution, weekend, traders and calendar (another agent's scope), and Ostium's market list.
