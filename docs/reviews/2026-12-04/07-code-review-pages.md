# Review: pages and routes (QFEX Monitor)

Scope: src/app/**, next.config.ts, src/components/pages/**, src/content/** (placeholders and contradictions only). Whole current code, read against data/snapshot.json and the dev server at :4030.

Checked live: all six pages and a 404 render with no `NaN`, `undefined`, `{x}` or `Infinity` in the visible text; all five redirects return 308, keep the query string, and keep the hash (`/execution?x=1` goes to `/compare?x=1#execution`, `/funding` to `/markets?x=1&view=funding`, `/calendar` to `/?x=1#this-week`); sub-page `<title>` uses the template; every page has one h1.

Result: no crash-level bug. Two figures that don't match their labels, and several risks where a null section shows an empty state that says the wrong thing.

## Bugs

### B1. "Cheaper on QFEX" at $100k counts pairs where one book could not fill the order
`src/components/pages/execution-panels.tsx:84-89` (`tally`), copy at `src/content/copy.ts:400` (`wins.note`).
The hint says "Counts only tickers where both order books can fill the order." `tally` only drops pairs where a cost is null. It keeps rows with `cost100kLowerBound: true`, whose cost is a floor.
Scenario in today's snapshot: PLTR on trade.xyz has `cost100kBps` 8.16 with `cost100kLowerBound: true`; QFEX is 20.31. The pair counts as "not a QFEX win" and goes into `n`, but the true trade.xyz cost is at least 8.16 and could be above 20.31. The tile "x of n at $100k" is wrong in either direction.
Fix: in `tally`, for `size === 'cost100kBps'` skip a pair when either row has `cost100kLowerBound`. Do the same in the medians (see R1).

### B2. Method page says the weekend study covers "the top 25 US stocks plus US100 and US500"
`src/content/method.ts` (weekend entry, "Covers the top 25 US stocks plus US100 and US500 over the last 12 complete weekends").
`snapshot.weekend.markets` is 25 in total, and the symbols include TLT, EWZ, IBIT, IGV, RSP, SPCX, NU, US100, US500. That is 25 markets, not 27, and 7 are not US stocks. The Hours page card and the Method page disagree by two markets and by what the markets are.
Fix: reword to "the 25 largest eligible markets (stocks, ETFs and the US100 and US500 indices)", or build the sentence from `weekend.markets`.

## Risks

### R1. 100k execution medians and KPIs show floors as plain numbers
`execution-panels.tsx:82` (`med`), `:162` (`bps(med('qfex','cost100kBps'))`), and `compare-panels.tsx:68-69` for the scorecard (that one uses $10k, so it is not affected).
`med` includes rows with `cost100kLowerBound`, and the KPI prints "8.2 bps" with no "≥". The dot chart and table do mark floors; the headline tile does not.
Fix: if any contributing row is a floor, wrap the value with `common.atLeast` or exclude floor rows from the median.

### R2. A failed calendar feed reads as "no events"
`src/app/(overview)/page.tsx:254-258` (`events={snapshot.calendar ?? []}`) and `src/app/markets/page.tsx:409` (`(snapshot.calendar ?? [])`).
`calendar` is null when the source fails. The Overview card then says "No earnings in the next 7 days." and "No releases in the next 7 days.". The Markets Earnings tab says "No company with an active market reports in the next 14 days." These are claims about the world. They should say the data is missing.
Fix: pass `snapshot.calendar` through; when null render `<Empty />` (the "No data for this section" copy). Keep the "none scheduled" copy for a real empty array.

### R3. Compare is blank when `share` is null, though Execution does not depend on it
`src/app/compare/page.tsx:34-43`. Likewise `src/app/hours/page.tsx:26-35` hides the weekend study when `hours` is null.
`/execution` redirects to `/compare#execution`. If `snapshot.share` is null, the whole page, execution included, is an empty card, though `snapshot.execution` is independent. `data/index.ts` `keepXyz` restores `share` from the committed file in most failures, so this is rare. When it happens, the execution section is lost.
Fix: render the share sections only when `data` exists, and still render `ExecutionSection` and the scorecard parts that don't need `share`. Same for hours and weekend.

### R4. "Shared tickers" means three different sets of tickers
`hours/page.tsx:64` (`vs.tickers.length`, 29 today), `compare-panels.tsx` `OverlapCard` (`share.overlap`, 15), `execution-panels.tsx:210` (`pairs.length`, 10). All three are worded "tickers on both venues" or "shared tickers".
The Overlap list leaves out NVDA, TSLA, MSFT, META, GOLD, SILVER and 8 others that the Hours page counts as shared (Method: overlap needs prices within 10%). A reader sees "29 tickers listed on both venues" on one page and 15 on the next.
Fix: word them differently ("29 tickers measured on both venues", "15 with matching prices", "10 order books read"), or use one definition.

### R5. Markets view tab goes out of sync with the address on same-page navigation
`src/components/pages/markets-board.tsx:50-63`.
The view is read from the URL once, in a layout effect on mount, and later written with `history.replaceState`. If a reader is on `/markets?view=funding` and clicks "Markets" in the sidebar (`/markets`), the component does not remount: the URL loses `?view=` but the funding view stays on. The reverse also fails: a soft link to `/markets?view=earnings` while already on `/markets` does nothing.
Fix: read the view from `useSearchParams()` (wrap in Suspense, or keep the pre-hydration script for first paint) and derive `view` from it instead of holding it in state.

### R6. No `global-error.tsx`; `error.tsx` can't catch the layout
`src/app/error.tsx`, `src/app/layout.tsx:42-43`.
`error.tsx` sits at the root segment, so it wraps pages but not `layout.tsx`. The layout calls `await getSnapshot()`. `getSnapshot` falls back to the committed file, so a throw is unlikely (a malformed committed JSON would do it), but if it does the reader gets Next's default 500 page, not the branded one.
Fix: add `src/app/global-error.tsx` (must include its own `<html><body>`), or move the `asOf` read out of the layout.

### R7. Not-found and error pages have no heading or specific title
`src/components/ui/empty.tsx:15` renders the title as `<p>`, used by `not-found.tsx` and `error.tsx`. The 404 page has no h1 and its `<title>` is the default site title ("QFEX Monitor: independent analytics for QFEX"). Screen-reader users get no page heading; the tab says nothing about the error.
Fix: give `Empty` a `titleAs` prop (or heading level) and use `h1` in `not-found.tsx`/`error.tsx`; export `metadata = { title: empty.notFound.title }` from `not-found.tsx`.

### R8. Overview, ISR window: build-time render uses the committed snapshot
`src/data/index.ts` returns the committed file when `NEXT_PHASE === 'phase-production-build'`, and the pages are prerendered then. The first visitor after a deploy sees whatever date is in `data/snapshot.json` until the first revalidation (3600 s after build). `unstable_cache` also has its own 3600 s, so a regenerated page can carry data up to about 2 h old. Neither is a bug; both mean "As of" can look old right after deploy. Mention only because the page header shows the date.
Fix (optional): none needed; consider `revalidate = 1800` on the page if "hourly" is promised in Method.

### R9. Per-weekend or per-venue "30 days" growth is index-based, not date-based
`src/app/compare/page.tsx:60-63` (`oiGrowth`) and `compare-panels.tsx:339-342`-area `VenueTable.growth` (`:408-411`): `series.at(-31)` after filtering out days where the venue is null.
If a venue has a missing day in the last 31 points, the "30 day" change spans 31+ days. Today's data appears gap-free, so the figure is right now.
Fix: look up the point whose `d` equals the latest date minus 30 days, and return null if it is missing.

### R10. Overview calendar shows 8 calendar days under a "next 7 days" label
`src/components/pages/this-week.tsx:50-52`: `daysBetween(today, e.date) <= DAYS` with `DAYS = 7` keeps today plus the next 7 days. Copy: "next 7 days". Today (4 Dec) the list reaches 11 Dec. Fix: `< DAYS`, or change the copy.

## Nits

- **N1.** `src/content/method.ts` hard-codes "three reads, one second apart, of ten tickers", "16 April to 24 July 2026 (67 days)", "top 40 markets (38 …)" and "28 days"; the pages use `execution.reads`, `volumeNote.candleDiscrepancy` and `hours.markets`. They match today; they will drift silently.
- **N2.** Sub-pages set `title` and `description` only, so `og:title`, `og:description`, `twitter:title` and `twitter:description` are the site-wide ones (confirmed on `/compare`). A shared link to Compare previews as the home page. Fix: add `openGraph: { title, description }` per page, or a `generateMetadata` helper.
- **N3.** `compare/page.tsx:139`: `hint ... .replace('{n}', String(volume?.markets ?? data.xyzMarkets ?? 0))` prints "covers all 0 of its markets" when both are null; use a dash or drop the hint.
- **N4.** `leaderboard/page.tsx:370`: when there are no profitable rows the "Top account" stat shows `–` with the note "Anonymous". Only reachable if every row has `pnl <= 0`, which the profitable-only list rules out today.
- **N5.** `compare-panels.tsx` Scorecard marks the higher off-hours share and the higher "Listed markets" as "Ahead". For off-hours share that is a thesis, not a ranking; either drop the highlight on those two rows or say what "ahead" means there.
- **N6.** `hours-panels.tsx:84-90`: in "Shared tickers" scope the chart draws QFEX and trade.xyz, but the Latest/High/Low stats are QFEX only, and they are not labelled as such.
- **N7.** Leaderboard rows with `startEquity` 9, `endEquity` 3, `pnl` 32,087 (rank 10) and `endEquity` 0 with `pnl` 24,004 (rank 12) feed "Combined equity" (`$221.6M`). End equity excludes withdrawals, so "Combined equity" understates what those accounts held. Data-layer source; consider a footnote.
- **N8.** Calendar data: FCEL is "earnings (post-market)" at 13:00Z (a pre-market time). Both lists print the label and time as given. Data source issue, not UI.
- **N9.** `markets-board.tsx` renders all three views in the DOM and hides inactive ones with `display: none`. This is fine for assistive tech, but it means the funding and earnings markup is always shipped; no action needed.

## Checked and found correct

- Revalidate (3600) and `maxDuration` in the root layout; no `cookies()`, `headers()`, `searchParams`, `no-store` anywhere in `src/app` or the page components, so nothing forces dynamic rendering. The only `no-store` is in `data/sources/http.ts` (fetch inside `unstable_cache`).
- No client component imports `@/data` (server-only); client panels import `@/data/types` only.
- Time-relative text: `AsOf` sets "Updated … ago" in an effect, so server and first client render match. No `Date.now()`, `Math.random()` or locale formatting in render paths (`toLocaleString('en-US')` is fixed locale).
- Placeholders: every `{token}` in `copy.ts` has a matching `.replace` at its use site; none were replaced with the wrong value. `method.ts` has no placeholders.
- Overview figures: 30-day volume vs previous 30 (`growth.volume.mom`), OI delta vs close 30 days earlier, fees delta uses `feesLow` to match the "low" value. Percent vs fraction: `share()` used for 0-1 fields, `pct()` for percent fields, throughout.
- Scorecard `ahead` direction for lower-wins rows is correct. Funding bucket counts sum to 237 = markets.
- Loading skeletons match their pages' main structure.

## Not checked

- Visual layout, charts and `src/components/ui/**`, `charts/**` (other reviewers).
- `src/data/**` correctness, beyond reading values from `data/snapshot.json`.
- Behaviour with a live-fetched snapshot where sections are null: I read the snapshot file, not a degraded one; the null-section findings above come from reading the code.
- Client-side hydration in a browser (I read the server HTML only; I did not run a browser or read the console).
- `opengraph-image.png` contents, `icon.svg`.
- `src/app/method/loading.tsx`, `src/app/globals.css` beyond the view-switching rule.
