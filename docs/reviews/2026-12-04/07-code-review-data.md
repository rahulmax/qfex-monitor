# Data layer review: QFEX Monitor

Scope read in full: src/data/** (build, index, cache, context, sessions, stats, types skim, sources/*, sections/*), scripts/**, src/lib/format.ts. Checked against data/snapshot.json (asOf 2026-12-04T08:15Z).

Snapshot sanity checks that passed: daily series has no gaps (281 rows, 2026-02-26 to 2026-12-03); classDaily sums match daily vol on every day; markets OI sum equals overview.oi; headlineQfexShare matches the venue figures; no NaN in funding APR; file is 269 KB, far below the 2 MB cache item limit; non-USD markets are 0.11% of OI, so the OI factor is currently harmless.

## Bugs

### 1. Holiday calendar covers only the current year (time bomb from 2027-01-01)
src/data/build.ts:116 fetches holidays for `${year}-01-01` to `${year}-12-31` only.
- hours.ts looks back 28 days and weekend.ts looks back ~12 weeks. From 2027-01-01 both windows include 2026 dates with no holiday data.
- Scenario: on 2027-01-10, Christmas 2026 (a Friday) is not in `us_equities`. hours.ts classes that day as an ordinary weekday, so closed-market volume is booked as `open` or `overnight` instead of `holiday`. weekend.ts keeps the Friday 2026-12-25 and Monday 2027-01-01 weekend as a normal point, so Friday close and Monday open are measured across a holiday. This lasts until the window rolls past (about 28 days for hours, about 12 weeks for weekend).
- Also, forward lookups on Dec 20 to 31 lack Jan 1.
- Fix: fetch from `addDays(today, -120)` (or the launch year start) to `addDays(today, +30)`. The endpoint takes from/to, so one call works.

### 2. axisTick prints "0.50", "0.10" instead of "0.5", "0.1"
src/lib/format.ts:249. The regex `/\.?0+$/` matches only the trailing "0", and the callback returns it unchanged unless it starts with ".". The doc comment says ticks read "0, 0.5, 1".
- Confirmed in node: axisTick(0.5, 1) gives "0.50", axisTick(0.1, 1) gives "0.10", axisTick(0.25) gives "0.25".
- Used by src/components/charts/time-series.tsx, so any axis whose max is under 2x the unit shows these.
- Fix: `body.includes('.') ? body.replace(/\.?0+$/, '') : body`. The guard is needed because "100" and "10" must not be stripped.

## Risks

### 3. Headline share is gated on trade.xyz only; any other venue failing inflates it
share.ts:216 (`headlineQfexShare`) and index.ts:33 (`keepXyz`). `total` sums `rwaOi ?? 0`.
- If Lighter, Variational or Ostium fails or is down, its OI counts as 0 and QFEX's share rises. Example: Lighter is 231M and Variational 165M against a total of 4.72B. Losing both takes the headline from 3.86% to 4.2% with no signal. That snapshot is cached for 1h.
- Same shape in `historyLatestQfexShare` (share.ts:184): it sums whatever the last history row has. DefiLlama often lags a day. If xyz is missing on the last day, QFEX's share reads about 100%.
- Same shape for `latest()` (share.ts:136): it takes the last key at or before `lastDay` with no staleness check. A series that stopped 5 days ago is shown as current. If all keys are after `lastDay`, `lastKey` is undefined and the result is 0, not null.
- Fix: make headline null unless xyz, lighter and variational are all non-null, or have keepXyz also restore the share when any venue is null. For history, require `last` to contain every key in HISTORY_KEYS, or step back to the last complete day. In `latest()`, return null when `lastKey` is undefined or older than N days.

### 4. One slow section sinks the whole build (no per-section deadline)
build.ts:355 `Promise.all` of sections, plus index.ts:14 `withBudget`.
- Hyperliquid retry policy is 7 retries at 0.5s doubling, about 64s of sleep per call, with up to 20s timeout per attempt, no jitter and no Retry-After. share's xyz volume pool (38 markets, 3 at a time), hours' xyz candles (3 at a time) and execution (up to 8 pool slots, each up to 4 HL calls) all run at once. Worst case is far past 100s.
- Result: the race rejects, `load()` returns the committed file, and every live QFEX figure (volume, OI, markets) is replaced by the committed snapshot for 5 minutes, because of a section that `keepXyz` is designed to survive.
- Fix: wrap each warnOn section in its own timeout (for example 70s), returning null, so keepXyz and null-handling take over. Add jitter, and honour Retry-After, in http.ts.

### 5. No global cap on Hyperliquid concurrency; three sections fetch the same `metaAndAssetCtxs`
share.ts:110, hours.ts:38, execution.ts:114 each call `fetchXyz()` separately, and concurrently.
- Triples the request load that causes the 429s, and the three sections can see different asset lists and OI if the call lands across a listing change. Overlap and execution matching then disagree.
- Fix: fetch once in build.ts and put it on `Ctx` (or memoize `fetchXyz` per build). Add a single HL semaphore (about 4) shared by candles and L2.

### 6. Abandoned build keeps running after the budget fires; timer never cleared
index.ts:14-18 and 52, 62.
- `Promise.race` rejects at 100s but `buildSnapshot()` continues. The next attempt starts 5 minutes later while the old one may still be retrying against Hyperliquid, so builds overlap and load stacks up.
- The 100s `setTimeout` is never cleared on success, so every successful build leaves a live timer.
- `diagnostics` (context.ts:22) is a module global reset at the start of each build. Overlapping builds wipe and write each other's notes.
- Fix: thread an AbortSignal from the budget into `getJson` (it already has an AbortController per attempt). Clear the timer in `finally`.

### 7. Response body has no timeout
http.ts:41 clears the timer in `finally` as soon as headers arrive; `.json()` and `.text()` run afterwards (lines 56-60).
- A server that sends headers and stalls the body hangs the promise forever. Sections then hang until the 100s budget, with the same outcome as risk 4.
- Fix: read the body inside `request` before the `finally`, or keep the timer running until `.json()` resolves.

### 8. A successful-but-partial build is cached for an hour
index.ts:41 caches whatever `buildSnapshot` returns, including nulls.
- `traders`, `calendar`, `weekend`, `hours` (without vsXyz) and `funding.tbill` (restored only by keepTbill) can come back null from a transient error and stay null for 1h. Only share, hours.vsXyz and execution are patched from the committed file.
- keepXyz also mixes ages. `committed.share` is attached to a fresh `overview`, so the share section's qfex figure (committed OI) can disagree with the live overview OI on the same page.
- Fix: if any section is null, throw (so nothing is cached and the 5-minute retry applies), or fill each null section from committed and mark it stale.

### 9. Funding schedules and holidays failures produce wrong numbers, not nulls, and a comment says otherwise
build.ts:110 says "if any of these fail the build fails", but `noteHolidays` (line 99) and `warnOn('funding schedules')` (line 117) swallow failures.
- Schedules null: `sch` is null, `paused` is false and `hoursPerWeek` is 168 for every market. Stock APR (115 h/week accrual) is then overstated by 168/115, about 46%, and the buckets, `oiWeightedApr` and `fundingHoursPerWeek` are all wrong while looking normal.
- Holidays fail: empty map, so every holiday is treated as a trading day with no diagnostic recorded.
- Fix: treat schedules as required for funding (set `fundingApr` null for non-24/7 markets when missing), and set a diagnostic or throw for holidays.

### 10. Candle failures up to 20% are accepted silently and cached
build.ts:146. `candleFailures > 20%` throws, anything under is kept.
- Those markets get vol30d of all zeros and drop out of firstTraded, listings and weekly change. `classDaily` is rescaled to the series total (k), so the class split quietly shifts toward the other classes.
- `diagnostics.candleFailures` records it but nothing reaches the UI.
- Fix: lower the threshold sharply (for example 2 markets or 2%), or retry the failures once before accepting.

### 11. `fxOf` returns 0 for an unknown currency and the market vanishes
build.ts:129, 157, 282. Missing rate gives `0`, so the market is skipped without a warning: its volume leaves `classRaw`, and its OI leaves `markets`, `totalOi` and shares.
- Live rates come from open.er-api.com (full list), so this mostly bites on the fallback table (8 currencies) or a new quote currency.
- Fix: log or record skipped tickers in diagnostics, and fail the build if skipped OI is above a small threshold.

### 12. trade.xyz volume history counts only currently listed markets
hyperliquid.ts:47 drops `isDelisted`, and share.ts:70 fetches candles only for current assets.
- A market delisted last month contributes nothing to its past days, so trade.xyz's historical volume is understated and QFEX's share (`qfexShare30dPrev`, per-day `qfexShare`) is overstated for earlier windows.
- Fix: note it in Method, or keep the delisted universe for volume history.

### 13. Window logic counts rows, not days
build.ts:409 (`window`), share.ts:92. If the series gets a gap (the code comment at share.ts:130 says DefiLlama's own QFEX series has them), "7d" would span more than 7 days while `oiOn(addDays(...))` looks up by date. The two disagree silently. Current data has no gaps.
- Fix: build `daily` over `dayRange(launch, yesterday)` with explicit zero or null rows, or check contiguity and throw.

### 14. Execution `cost10kBps` is a floor with no flag
execution.ts:77, 156. `buyCostBps` returns `full: false` when the book is too thin, and `full10k` is computed but never leaves `Read`. Only `cost100kLowerBound` exists in the schema. For the top 10 matched markets this is unlikely, but a thin book would show a low figure as exact.
- Fix: add `cost10kLowerBound`, or return null when `!full`.

## Nits

- build.ts:243: top-level `markets` rounding happens before `totalOi` is summed. Error is under a few dollars, harmless.
- hours.ts:68-72, 149: `vsXyz.tickers` lists every matched ticker even when its QFEX candles failed (row dropped from both sides). The list can be longer than what was measured.
- build.ts:71 `percentShares` and format.ts:109 `sharesOf` are two copies of the same largest-remainder code, and `pctChange` (build.ts:87) and `change` (format.ts:139) differ on negative bases (null vs a result). No divergence in output today.
- hyperliquid.ts:52: `Number(ctx.openInterest) * markPx` can be NaN if either string is malformed; no finite check on `oi` or `vol24h`, and `fetchFundingHistory` does not drop NaN rates (a NaN would make `oiWeightedApr` NaN). Current data is clean.
- lighter.ts:8: classification is a hard-coded ticker allowlist. A newly listed stock on Lighter counts as crypto and is silently excluded; there is no diagnostic listing unclassified symbols.
- weekend.ts:53: Friday close uses the 15:00 NY candle. On early-close Fridays (day after Thanksgiving, Christmas Eve) the close is 13:00, so Friday "close" is an after-hours price. hours.ts documents early closes as unhandled; weekend.ts does not mention it.
- build.ts:115: `'2026-02-01'` is a hard-coded start date for the daily series.

## Not checked

- Live API behaviour (no network calls): Hyperliquid limits, DefiLlama lag, whether the QFEX candle `usdVolume` is in local currency (taken from comments and the method text).
- Whether Next 15 allows `unstable_cache` nested inside `unstable_cache` (build.ts candle sections inside index.ts's outer cache). `cachedSection` falls back to in-memory if the cache layer errors, but I did not verify that path under Vercel.
- Stale-while-revalidate behaviour of the outer 1h cache on Vercel (background refresh after the response may be frozen).
- Settled method decisions in src/content/method.ts, the 10x candle discrepancy scaling, and fee tiers against docs.qfex.com.
- Types.ts was only skimmed for the schema comparison; I compared snapshot-schema.ts to the builders' output shapes and found no mismatch (the schema is strict only on `traders`; `share.history` uses catchall(n), so an unexpected venue key would pass).
- UI components other than the one `axisTick` caller.
