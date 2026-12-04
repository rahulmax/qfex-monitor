# Data review fixes (2026-12-04)

Commits: f93b745 (code), 6557491 (regenerated snapshot). Typecheck and lint clean. One `pnpm snapshot` run (54 s), schema guard passed.

## Per item

1. Holidays: fetched from today - 130 days to today + 30 days, across year ends. Hours and weekend need holidays and no longer run without them.
2. Headline share: `headlineQfexShare` is null unless all five venues were read (a null venue was counted as 0 before). I chose null over excluding a venue, because a smaller denominator would change what the number means. `fillFromCommitted` in `index.ts` then uses the committed share and lists `share` in the new `staleSections`. `historyLatestQfexShare` now uses the latest day on which every history venue has a point, within 3 days. `latest()` returns null for a series older than 3 days.
3. Isolation: each section has a 70 s deadline and becomes null on overrun. `buildSnapshot({ budgetMs })` owns the 100 s timer, clears it, and aborts the build's requests on overrun. Diagnostics are per build (`scope.ts`, AsyncLocalStorage), so an abandoned build cannot overwrite the next one's notes. `keepXyz` is replaced by `fillFromCommitted`, which covers share, hours, weekend, execution, traders, calendar and funding. Cache key is now `snapshot-v4`.
4. `fetchXyz` runs once per build (`ctx.xyz`). All Hyperliquid calls share 4 slots, with retries cut from 7 to 5.
5. `http.ts`: the timeout stays armed until the body is read. Backoff has jitter and honours Retry-After. The build's abort signal cancels attempts.
6. Funding: if schedules fail, `fundingApr` is null for every market and the funding section is null (filled from committed). Holidays failing: hours and weekend are null, with a diagnostic. Stale comment removed.
7. `fxOf` = 0: active markets with no rate are listed in diagnostics `skippedNoFxRate`. The build throws if they hold more than 1% of contract OI.
8. Candles: one retry pass, then the build fails above max(2, 2%) missing markets. Count and tickers are in diagnostics. Hourly candle misses for hours and weekend: section fails above 10%. A failed fetch is not cached by `cachedSection` (it throws).
9. 7d and 30d windows, `vol7dAvg`, class 30d volume, fees windows, trade.xyz share windows: selected by date. A missing day no longer shifts the window. (UI `oiGrowth` / `VenueTable.growth` in R9 are UI code and were not touched.)
10. `cost10kLowerBound` added to execution rows, schema and types.
11. Dedupe of share/percent helpers: skipped, not trivial. Also hardened: non-finite trade.xyz and funding values are dropped; Lighter symbols counted as crypto over $100k OI are listed in diagnostics; hours `vsXyz.tickers` lists markets actually measured.

## New fields (additive)
- `Snapshot.staleSections: string[]`
- `ExecutionRow.cost10kLowerBound: boolean`

## Not done
- Review #12 (trade.xyz history drops delisted markets): not changed; it needs a data source that does not exist.
- Untested in the Next runtime: AsyncLocalStorage scope inside `unstable_cache`, and the abort on overrun.
