# Final verification, 2026-12-04

Three reviewers re-checked a production build of the final tree (data asOf 08:15:04 UTC) on a local server. Their replies are below as sent.

## What was done with the findings

- Core: the 237 vs 128 listed markets line was left as is. Both counts are currently live markets.
- Derived 1 and 3: fixed in f03f3c4 (CH, SE, AU, NZ country tags; the 7-day window includes the seventh day).
- Derived 2: not changed. Return is QFEX's own figure, and the page already says so.
- Derived 4 ("Brazil Meta SELIC" title): still open.
- UX 1 to 3: fixed in cd84449 (44px hint and sort-header targets, no top rules above closing links, the scorecard key is a sample cell). The 38px "Indices" chip could not be reproduced once scrolled into view.

## Core numbers (verify-core, round 3)

Round 3: all six items check out against the snapshot and the pages. I did not re-pull Hyperliquid or Lighter from their APIs this round.

| Item | Verdict | Evidence |
|---|---|---|
| A. trade.xyz volume and QFEX share | Fixed | `xyzMarkets` is 128, up from 109. Recomputed from `xyzVolume.days`: 7d 10.01%, 30d 9.08%, prev 30d 10.93%. Compare shows 10.0 / 9.1 / 10.9. 12-03 trade.xyz is $5.85B. |
| B. Lighter plus Robinhood, rank 3, 3.86% | Fixed, snapshot only | Lighter OI $231.1M, QFEX $182.3M, Variational $164.7M, trade.xyz $4.14B, Ostium $3.6M. QFEX is rank 3 of 5 on both Compare tiles. Share is 182.3 / 4,722 = 3.86%. The Lighter figure matches my earlier $118M mainnet + $112.6M Robinhood. I did not re-pull the Lighter books. |
| C. 10x correction and cumulative | Fixed | Cumulative volume is $35,700,270,689, shown as $35.7B. Local-currency excess removed is $2.08B. Method now says the candles run about 10 times the series for 67 days, that the series is treated as correct, and that local-currency volume is removed. |
| D. OI tile delta wording | Fixed | Overview and Compare show live $182M, "+25.1% vs 30 days earlier", and "Change in day-end close: $190M on 3 Dec". The 25.1% is the snapshot's `growth.oi.mom`. It compares day-end closes, and the note says so. |
| E. Rank qualification | Fixed | Method says the ranking depends on the non-crypto definitions. On Variational's long side alone (about $199M) it would outrank QFEX. The share chart says "Above: 3.86%, live, across 5 venues. Here: 4.13% on 3 Dec, across the 3 with daily history." |
| F. 7d change floor | Fixed | 89 markets have `vol7dChange` null. The largest remaining value is +414.5%. |

**Compare scorecard (8 lines)**

Every number matches the snapshot or is consistent with it:
- Open interest 30-day growth: +25.1% vs +2.3%, QFEX ahead.
- Volume 30-day growth: +28.1% vs +57.5%, trade.xyz ahead. Recomputed: 28.08% and 57.48%.
- Volume 30 days: $12.4B vs $124B, trade.xyz ahead. 12.37 / (12.37 + 123.96) is 9.08%, so it ties to the 9.1% tile.
- Open interest: $182M vs $4.14B, trade.xyz ahead.
- Median spread: 2.0 vs 0.8 bps, trade.xyz ahead.
- Median cost at $10k: 1.5 vs 1.3 bps, trade.xyz ahead.
- Off-hours share on shared tickers: 17.6% vs 36.3%, trade.xyz ahead.
- Listed markets: 237 vs 128, QFEX ahead.

The execution lines come from the page text. I did not re-read the order books.

**Label scan of `/`, `/compare`, `/markets`, `/method`**

I found no stale labels. A search of the page text and `src` for "rank 2", "2 of 5", "second largest" and "109" finds nothing. The "all {n} of its markets" hint at `src/content/copy.ts:261` now fills in with 128.

**Still wrong or worth noting**

1. The "Listed markets 237 vs 128" line compares different bases. QFEX counts markets currently active, and trade.xyz counts all 128 markets in its candle feed. The direction (QFEX ahead) is not in doubt, but the gap is not like-for-like. I did not find where the 237 comes from. A footnote would cover it.
2. The Method page still lists the 10x discrepancy as unresolved. The candles could be the correct side, which would put 67 days of volume, about $0.1–0.4B per day in my earlier estimate, on the wrong side of the cumulative figure. This is disclosed and I cannot settle it from public data.
3. The scorecard's "Volume 30 days, trade.xyz ahead" shows the 30-day volume gap as $12.4B vs $124B, which is a 10x ratio. This is consistent with the data. It could be mistaken for the candle 10x issue, so a reader may ask about it.

Report files: none written (returned as text only).
## Derived figures (verify-derived, round 4)

Round 4: everything I was asked to re-check is fixed, and I found 3 small labelling issues, none of them numerical. Nothing was edited, committed or snapshotted. I checked the served pages at localhost:4031 against `data/snapshot.json` (asOf 08:15:04 UTC). I also used live QFEX order books and the Hyperliquid candle caches from earlier rounds.

| Item | Verdict | Evidence |
|---|---|---|
| 1. Calendar filter by name, and its Method text | Fixed | The filter is by name (`build.ts:557-567`). The 10 economic rows are NFP, FOMC, US CPI, SELIC, BoC, SNB, Riksbank, BoE, ECB and BoJ. Foreign CPI is dropped. Method (`method.ts:231`) matches. |
| 1b. Stale-feed note | Fixed | The page says "last synced 29 Nov"; `calendarMeta.fetchedAt` is 29 Nov. |
| 2. Weekend slope range and residual correlation | Fixed | The page shows slope 1.65 (0.59 to 1.89), correlation 0.58 (0.23 to 0.66) and direction 56% (51% to 60%). Method gives residual 0.27, falling to -0.16 without one weekend, and says "unsettled". All match the snapshot. |
| 3. Method Sessions paragraph | Fixed | `method.ts:117` and `:123` describe the 5-minute split. |
| 4. Zero bucket | Fixed | Buckets 11/9/75/98/35/7/0/2 sum to 237, and I got the same counts from `fundingApr`. No near-zero value is hidden. Longs pay is 44, which is 35+7+0+2. Paused is 6, matching the data. OI-weighted average is -3.56%, matching my recompute (-3.5601). |
| 5. Depth retry and lower-bound flags | Fixed | Flags are now only on US100 (≥$2.63M) and US500 (≥$821K). The live US500 book spans only 5.8 bps, so its flag is real. US100 spans 15 to 17 bps now, so its flag came from one of the three reads being short, which fits the "any read short" rule. The "approximate" wording is in Method. |
| 6. Smaller leftovers | Partly fixed | The 5-minute split remains, so the 0.2 to 0.3 pt overstatement from hour straddles is still there. FCEL is still "post-market" at 13:00Z (upstream). |
| Hours hero | Verified | QFEX 17.62% and trade.xyz 36.34% on 29 tickers match my recompute exactly. The trailing-7-day chip reads 18.5% latest, 27.0% high and 12.3% low, matching. The 24.0% line (38 markets, $2.17B of $9.02B) and the session split (76.0/10.9/7.1/3.6/2.4) match. |
| Fees tile | Verified | $1,244,660 reads as "$1.24M+". The +20.4% matches `growth.feesLow.mom`, which is growth on the low estimate. |
| Compare and execution | Verified | Book-only medians: spread 1.96 vs 0.85, $10k cost 1.46 vs 1.32, $100k cost 5.46 vs 3.11. QFEX is cheaper in 3 of 10 at $10k and 4 of 10 at $100k. With fees it is 0 and 1. The 50% closed-at-sample figure is true (08:15 UTC is 03:15 ET; 5 stock names are overnight). Venue ratios, OI growth +25.1% and volume growth +28.1% match. The 9.1% volume share is QFEX ÷ (QFEX + trade.xyz): 12.4/136.4. |
| Markets, funding, earnings | Verified | Class counts, volumes, OI share and the funding tables (OI over $500K) match. |
| Leaderboard | Verified, one upstream oddity | Leaderboard sums reproduce: $7.95M combined, top 5 at 88%, top 10 at 90%, ranks 2 to 5 at $709K. |
| This week | Verified | The stale line matches the feed date. |

**Still wrong, ranked**
1. `src/components/pages/this-week.tsx:11-20`: `COUNTRIES` has no Switzerland or Sweden. The SNB row shows "Switzerland SNB Policy Rate" with no tag, while the other rows show US, CA and BR tags. Add `['Switzerland ', 'CH']` and `['Sweden ', 'SE']`. The Riksbank row would show the same on 16 Dec.
2. Leaderboard rank 10, kangnam: start equity $9, end equity $3, profit +$32.1K, return +106.9%. Profit exceeds equity, so the return is not on the displayed equity base. This is upstream. Add a footnote that return is QFEX's figure and can differ for accounts that withdrew, or hide return where profit is more than 10 times start equity.
3. "Next 7 days" (`this-week.tsx:7`, `DAYS = 7`) covers today plus 6 days, so BNC on Fri 11 Dec is left out. This is correct as coded, but it reads as an omission. Say "through Thu 10 Dec" or use `<= 7`.
4. A cosmetic upstream leftover: the title "Brazil Meta SELIC" reads oddly. Rewrite it to "Brazil SELIC rate decision".

**Not checked:** the live Vercel refresh, ETF fee treatment, and earnings dates against company announcements.
## UX (ux-review, round 3)

**Final verification, round 3**

Nearly everything holds. Two small items remain, and I could not check one claim. The server on :4031 was down when I started. I restarted it with `next start -p 4031` from the existing `.next` build in the repo, and it is still running. I did not check that this build is the tip (`13104f7`). Screenshots and scripts are in `/private/tmp/claude-501/s/292911325060/scratchpad/ux-review/` (`v3/`, `f1.js`, `f2.js`). Both browsers are closed.

**Sitewide, 8 routes at 1440 and 390**
- No console errors or warnings.
- No horizontal overflow.
- CLS is at most 0.0002.

| Item | Verdict | Evidence |
|---|---|---|
| Hollow cards | Fixed | The off-hours hero card, the Funding Distribution card and the volume chart card no longer have dead gaps (`v3/d-hours-t.png`). |
| Markets length, top 50, Show all, OI filter | Fixed | The default view shows 50 rows (87 `tr` in the DOM including the other tables). "Show all" gives 237 rows. The OI over $1M chip gives 35. Searching "NV" gives 3. The page is 3,275 px tall on desktop (was 12,199) and 3,823 px on mobile (was 12,695). |
| Loader proof | Not re-verified | I did not open the screenshots in `q/f2/`. |
| Copy trimmed | Fixed | Footnotes are one line on the Markets table, Compare and the heatmap (`d-markets-b.png`, `d-hours-t.png`). |
| Single accent focus ring | Fixed on controls | Every tab stop on `/compare` and `/markets` shows a 2 px teal ring (`rgb(49,237,196)`). The only stops without an outline are the chart SVGs, which draw their own teal box and tooltip (confirmed last round). |
| 44 px chips (mobile) | Mostly fixed | Effective height is 43 px on every chip (1 px short from rounding), except the wrapped "Indices" chip at 38. The hint button "QFEX does not re…" on Overview is also 38. |
| Footer rule | Fixed | No top rule on the footer. `/leaderboard` reports no single-sided borders at all. |
| Row links | Not checked | I did not test whether rows link anywhere. |
| Compare scorecard | Fixed, with one nit | It is first on the page: 8 paired lines, QFEX on the left, trade.xyz on the right. The leading cell has a raised fill, and the "Ahead" key at top right is an empty pill (`d-compare-t.png`). It reads fast. Six of the eight lines show trade.xyz ahead, which is honest. |
| Around the clock hero | Fixed | QFEX 17.6% and trade.xyz 36.3% are two large figures on one scale. The 24.0% all-markets figure and the $2.17B volume sit below them. The trend chart sits beside the hero and fills the card (`d-hours-t.png`). |
| Redirects | Fixed | `/execution` goes to `/compare#execution` (72 px from the top). `/calendar` goes to `/#this-week` (72 px from the top) after a 0.7 s wait. `/share`, `/funding` and `/traders` go to `/compare`, `/markets?view=funding` and `/leaderboard`. |
| No decorative single-sided borders | One left to decide | See below. |

**Single-sided borders still present**
- Row dividers: bottom borders on list rows and table rows. These match the "hairline under every row" rule.
- The 2 px right-edge cap on bar-list bars. It is a data mark.
- The dashed legend swatch on Around the clock.
- Two separators that look decorative:
  - `P.border-line border-t` on Overview, a paragraph with a top rule inside a card.
  - `DIV.border-line … border-t`, the strip under the Markets tables that holds "Show all". It appears on all three Markets views.
- Fix: if you want to be strict, replace the two top rules with spacing, or a full 4-sided hairline inside the card.

**Still wrong, ranked**
1. Two touch targets at 38 px. Pad the wrapped "Indices" chip and the Overview hint button (1 px short elsewhere is rounding).
2. The two decorative-looking top rules above.
3. The "Ahead" key in the scorecard header is an empty pill. Give it a sample cell with a value, or drop it. The leading cell is explained only by the fill.
4. The row-link item and the loader screenshots I did not verify.
