# Fixes for the 2026-12-05 code review

All five findings checked against the code and found valid. Each is fixed as below. lint and typecheck pass; every page renders in dev with no errors.

## 1. Fallback sections under a fresh timestamp

- `fillFrom` (moved from `src/data/index.ts` to `src/data/build.ts`, so the deploy script can use it) now records, for each filled section, when its numbers were read: `staleAsOf` on the snapshot. A section the base had itself filled keeps its own, older date.
- `staleNote(snapshot, sections)` in `components/ui/page-header.tsx` turns that into one sentence per date, for example "Market share and execution are from 4 Dec 2026, 08:05 UTC: the latest update could not read them." `PageHeader` shows it under the description. Each page passes the sections it shows: Overview calendar; Compare share, execution, hours; Trading hours hours, weekend, premium, share; Markets calendar, funding, flows; Leaderboard traders; Method hours, weekend, execution.
- Compare: when share is filled from an earlier snapshot, QFEX's open interest and its 30-day growth on the scorecard come from this read's overview, so QFEX's row is all one date. trade.xyz's figures are the older ones, and the header says so.
- Not changed: the calendar's own stale line still follows `calendarMeta`. When the calendar section is filled, the page notice now says how old it is.

## 2. Deploy check could overwrite a good fallback

- `missingFrom` in `scripts/build-snapshot.ts` now checks every section the runtime fills, with the same test for share: `share.headlineQfexShare`, `hours`, `weekend`, `funding`, `traders` and `calendar` added.
- Before that check, sections this run could not read are filled from the file it replaces, with their dates, so a gap in one upstream no longer erases the fallback for it. If something is still missing after that, the file is not written.
- Checked offline: a copy of the snapshot with funding, traders, calendar, weekend and the headline share nulled comes back filled, each dated from the old file; filled a second time, the dates stay the first ones.

## 3. Session activity and paused tape after 5,000 trades

- The feed keeps a running count of trades received and per-market totals (count, notional, bought notional, largest trade) next to the capped tape list. Both reset when the last trade subscriber leaves.
- The activity card reads the totals, converting each market at its rate. The paused tape counts new trades from the running count.

## 4. Other traffic could hide a stalled market_stats

- The watchdog also times market_stats on its own: subscribed and silent for 20 s on an open socket means reconnect, whatever the index and trade streams are doing. The timer starts when the socket opens and when market_stats is added to an open socket. Trades are not timed, since they can be quiet for minutes.

## 5. Countdown froze at render time

- `Hint` takes `text` as a function. It is worked out when the hint opens and again every 30 s while it stays open. `Countdown` passes one.
- Not changed: "Past" and "Next" on This week still come from the snapshot time. The page regenerates hourly, so they can be up to an hour behind the countdown. Making them follow the reader's clock would mean rendering the card on the client; left as it is.
