# Code review

Reviewed 2026-12-05 against commit `19f230e` and the current working tree.

Scope: snapshot construction and fallback handling, upstream adapters, live feed lifecycle, page consumers, and shared UI components. Five actionable findings follow, ordered by impact. P2 means a correctness issue to fix in the normal development cycle. Application code was not changed.

## 1. [P2] Fallback sections appear under a fresh timestamp without disclosure

**Location:** `src/data/index.ts:28–79`; `src/app/compare/page.tsx:73`.

`fillFromCommitted()` replaces failed sections with the committed snapshot and records their names in `staleSections`, but no page or component reads that field. The overall `asOf` remains the new build's timestamp. Consequently, a failed venue request can display yesterday's share, rank, and venue OI under today's “as of” time. The Compare page also combines the fallback QFEX OI with growth and history from the new snapshot. Calendar fallback copies the old `calendarMeta` unchanged, so an originally fresh calendar need not display its existing stale warning either.

**Verification:** Searching `src` and `scripts` for `staleSections` finds only producers, the type, and the schema—no UI consumer. Follow a build where `share.headlineQfexShare` is null: the entire committed share is substituted while the page header still receives `snapshot.asOf`.

**Suggested fix:** Preserve a source timestamp for each substituted section and surface its fallback status on affected cards. Keep paired values and comparisons on a consistent snapshot basis, or explicitly disclose the different dates.

## 2. [P2] The deployment completeness check can overwrite a good fallback with missing data

**Location:** `scripts/build-snapshot.ts:29–37,65–74`.

The script describes the committed snapshot as a complete fallback, but `missingFrom()` does not check `funding`, `traders`, `calendar`, `weekend`, or `share.headlineQfexShare`. These fields are nullable in the schema. If one of their upstream requests fails while the checked sections succeed, the script accepts and writes the incomplete snapshot. The deployed site then loses both the section and the previous good fallback for subsequent runtime failures. A missing venue can similarly replace a previously usable headline share with null.

**Verification:** Executed the actual `missingFrom()` function against a copy of `data/snapshot.json`, setting all five fields above to null. It returned `[]`, allowing the write path. This reproduction did not modify the snapshot file.

**Suggested fix:** Before writing, either require every section needed by the fallback policy or merge failed sections from the previous validated snapshot, retaining their original timestamps and stale markers. Apply the same share completeness criteria at deployment and runtime.

## 3. [P2] Session activity and paused-tape counts break after 5,000 trades

**Location:** `src/lib/live/feed.ts:253–269`; `src/components/pages/live-board.tsx:85–105,157–158`.

The feed truncates its trade list to 5,000 entries. The activity card, labeled “Since you opened this page,” calculates its count, volume, buy share, and largest trade from that truncated list. After the cap, the count freezes, cumulative volume can decrease, and an earlier largest trade disappears. The paused tape also uses array-length differences, so pausing at the cap permanently reports zero new trades even while messages arrive.

**Verification:** Loaded the actual feed implementation in an isolated Node VM and injected 5,001 distinct $1 trades. The published list and derived volume were both 5,000 instead of 5,001; the paused-at-cap difference was zero.

**Suggested fix:** Maintain session aggregates and a monotonically increasing received-trade counter separately from the bounded tape buffer. Use that counter for the paused-tape delta and reset aggregates when the last trade subscriber leaves.

## 4. [P2] Traffic on one channel can hide a stalled market-statistics stream

**Location:** `src/lib/live/feed.ts:177–207`.

The watchdog measures one `lastMessage` timestamp for all channels and refreshes it for any successfully parsed JSON, including unrecognized message types. On `/live`, frequent index updates or trades can therefore keep the socket marked live indefinitely after `market_stats` stops. The Markets page can also inherit this healthy-looking status and old statistics when navigating from Live. Consumers retain the previous values, and the watchdog never reconnects while unrelated traffic continues.

**Verification:** The feed VM confirmed that an unrecognized heartbeat refreshes `lastMessage` without updating statistics. By inspection, every underlier/trade message follows the same shared timestamp path, while the watchdog has no statistics-specific age check.

**Suggested fix:** Track freshness separately for subscribed channels that have an expected update cadence, especially `market_stats`. Reconnect or resubscribe when that channel exceeds its deadline, and expose stale statistics to consumers. Do not treat an idle trade stream alone as a connection failure.

## 5. [P2] Event countdowns freeze at the initial render time

**Location:** `src/components/ui/countdown.tsx:37–39`.

`Countdown` computes `untilText(..., new Date())` only when its component renders. It has no timer or open-event handler to refresh that calculation. Opening the tooltip later only changes state inside `Hint`; it does not recompute the parent's text. A page left open across an event can therefore still say the release is in the future after it has happened. `ThisWeek` also determines its “Next” and “Released” states from the fixed snapshot timestamp.

**Reproduction:** Open the overview shortly before a scheduled release, leave it mounted until after the release, then hover or focus the event. The tooltip retains the relative time calculated when the page hydrated. This finding is based on the component state/update path; a browser timing test was not run.

**Suggested fix:** Compute the relative time when the tooltip opens and refresh it while open, or use a shared minute clock. Use the same current clock for event status if those labels are intended to describe the present.

## Validation and limits

- `pnpm lint`: passed with no ESLint warnings or errors. Next emitted a deprecation notice for the lint command.
- `pnpm typecheck`: passed.
- `pnpm build`: passed; all 13 static pages generated. The local deployment snapshot step deliberately reused the committed data, so this does not validate live upstream collection or Vercel regeneration.
- Isolated checks reproduced trade-buffer truncation, watchdog timestamp handling, and the incomplete-snapshot acceptance path without network calls or application edits.
- No browser interaction suite, production deployment, external API contract audit, or dependency vulnerability audit was performed. The findings above concern behavior supported by the repository code and targeted checks.
