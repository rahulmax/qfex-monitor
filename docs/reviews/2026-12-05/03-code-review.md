# Code review

Date: 2026-12-05. Reviewed commit `17b764f` and the current working tree. The previous root `review.md` was removed before this review; this is a fresh report.

Scope: data calculations, snapshot fallback and deployment checks, live-feed lifecycle, comparison components, and recent tooltip changes. The earlier review and its fix report were checked to avoid reporting resolved issues as outstanding. Four findings remain below. All are P2 correctness/reliability issues; no application code was changed.

## 1. [P2] Historical open interest is recalculated using today's market mix

**Location:** `src/data/build.ts:298–310`.

The builder computes one conversion factor from current contracts (`oiNow / oiRawNow`) and applies it to every historical daily OI point after the first non-USD trading day. A factor calculated from today's mix of currencies is not valid for a past day's different mix. Changes in current non-USD positions can therefore rewrite past OI even when both historical source records and FX rates remain unchanged. This affects OI charts, growth calculations, turnover, and historical venue shares. It is a separate issue from the documented choice to use current FX rates for history.

**Reproduction:** Use a historical day with 1,000 USD of OI plus 1,000 units of a currency worth $0.01. Actual converted OI is $1,010. With the same current mix, the code's factor is 0.505 and reproduces $1,010. Change only today's foreign-currency OI to 100,000 units while retaining current USD OI at 1,000. The factor becomes 2,000 / 101,000, and the same historical raw total of 2,000 is now reported as approximately $40. This numerical fixture was executed locally.

**Suggested fix:** Aggregate historical OI per market and date, converting each market separately. The flows builder already reads per-market OI history and converts contracts using daily prices. Reuse that approach with completeness checks; leave unavailable history missing or explicitly approximate rather than applying today's currency composition to the past.

## 2. [P2] The comparison scorecard treats incomplete-book costs as exact and picks a winner

**Location:** `src/components/pages/compare-panels.tsx:73–75,101–108,119–121`.

`Scorecard` calculates its $10k book cost using ordinary `median()`, discarding `cost10kLowerBound`. It then formats the result as an exact cost and highlights the lower-cost venue. When the visible book cannot fill the order, that number is only a floor; the actual cost can exceed the other venue's cost. The detailed execution section already uses `medianCost()` to preserve this distinction, so the scorecard can contradict the detailed results on the same page.

**Verification:** Executed the repository's `cost`, `median`, and `medianCost` helpers with a QFEX row whose fee-inclusive cost is 11 bps, fee is 10 bps, and lower-bound flag is true; the comparison row has an exact 14 bps cost including a 9 bps fee. The scorecard inputs become exact-looking 1 versus 5 bps and its winner logic favors QFEX. The detailed helper correctly returns `{ value: 1, floor: true }` for QFEX. An actual QFEX cost above 5 bps remains possible.

**Suggested fix:** Carry the median's lower-bound status into the scorecard, show “at least” where applicable, and suppress a winner when the available bounds cannot establish one. Reuse the bound-aware execution helpers to keep both displays consistent.

## 3. [P2] A failed volume-history request bypasses the share fallback

**Location:** `src/data/build.ts:747–749`; `scripts/build-snapshot.ts:32–38,84–96`.

`buildShare()` can return valid current venue metrics and a valid headline share while `xyzVolume` is null after a candle-history failure. `fillFrom()` only considers the whole share object, `xyzMarkets`, and `headlineQfexShare`; it never fills missing `xyzVolume`. At runtime this removes the volume chart and share metrics despite a usable committed series, and the section is not marked stale. At deployment, `missingFrom()` does require `xyzVolume`, so after retries the script rejects the entire otherwise fresh snapshot even though the previous file contains the missing series.

**Verification:** Ran the actual `fillFrom()` implementation against a copy of the committed snapshot with only `share.xyzVolume` set to null. The base contained volume history, but the result still had `xyzVolume: null` and `staleSections: []`.

**Suggested fix:** Add fallback handling for this nested field, preserving its source date, or treat missing volume history as grounds to replace the whole share section. Align the runtime fill criteria with the deployment completeness check. Cover a partial share failure, not only a fully missing share section.

## 4. [P2] The watchdog aborts slow WebSocket handshakes after five seconds

**Location:** `src/lib/live/feed.ts:156–176,203–213`.

`open()` starts the watchdog immediately, but `lastMessage` is initialized only in `onopen`. On a fresh feed it is zero; after an idle period it belongs to the previous connection. The generic watchdog condition does not require `WebSocket.OPEN`, so its first five-second tick treats a still-connecting socket as stale and closes it. A handshake taking six seconds never gets the intended 20-second allowance, and repeated attempts can keep failing under the same network conditions.

**Verification:** Loaded the actual feed class in an isolated VM with a fake clock and a socket held in CONNECTING. Subscribed to market statistics and advanced five seconds. The first watchdog callback closed the socket and moved the feed to `reconnecting` before any `onopen` event.

**Suggested fix:** Initialize a connection-attempt timestamp when creating the socket and enforce a separate handshake timeout, or start the message-freshness watchdog after `onopen`. Keep a bounded connection timeout so a socket that never opens still recovers.

## Checks and limits

- `pnpm lint`: passed; Next emitted only its lint-command deprecation notice.
- `pnpm typecheck`: passed.
- `pnpm build`: passed, including generation of all 13 static pages. The local build reused the committed snapshot as designed.
- Offline fixtures exercised the actual fallback function, feed class, and execution-cost helpers. A numerical fixture demonstrated the historical OI conversion error. Fixtures did not modify application code or the committed snapshot.
- No browser interaction test, live upstream contract audit, dependency vulnerability audit, or production/Vercel regeneration test was performed. Passing build checks do not establish correctness of the data or failure paths described above.
