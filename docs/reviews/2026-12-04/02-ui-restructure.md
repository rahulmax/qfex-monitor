# UI restructure report (ui agent, 2026-12-04)

Repo: the repo, branch main. Not deployed. Port 4030 is free.

## Result

The site is six pages, with the review's widget order and all the UX fixes in. typecheck, lint and build pass on the final tree.

## Commits (on top of eec1357)

- ebe03b4 Nine pages down to six, with the review's widget order and UX fixes
- 9fbbce0 Method: new page names, volume correction, venue and growth definitions
- 08817fd Loaders for the six-page layouts
- 6fd9627 Markets and venue tables: symbols with a currency tag fit, short venue names on small screens
- ce33c85 Docs: six-page structure, table and touch rules, refreshed shots

The first commit is large. The pages share copy.ts, globals.css and data-table.tsx, so I could not split it by page and keep each commit building. I typechecked that commit on its own in a scratch worktree. The full build ran on the final tree only, not per commit.

## What changed

- Routes: / , /hours, /compare, /markets, /leaderboard, /method. Redirects (308, checked with curl): /share -> /compare, /execution -> /compare#execution, /funding -> /markets?view=funding, /traders -> /leaderboard, /calendar -> /#this-week. OG image returns 200; an unknown path returns 404.
- Overview: 30-day volume (lead), OI, volume since launch, estimated fees, each with month-on-month growth. Off-hours callout. Range control sits above the charts it drives. Daily volume with a 7-day average, OI, class stack, class mix as a bar list, top markets table (volume or OI), This week.
- Around the clock: off-hours share with the trade.xyz benchmark, share over time, sessions with the class split, heatmap, weekend vs Monday with leave-one-out ranges, slope and sample size, hit rate by weekend.
- Compare: share tiles, QFEX share over time on its own scale, indexed venue lines, QFEX vs trade.xyz volume, venue table, shared tickers by QFEX share, execution with sample context, depth capped at six, lower bounds as ">=", detail table collapsed.
- Markets: summary strip, then All markets / Funding / Earnings behind one control. New columns: OI share, 7-day volume change. Prices are always USD. Funding leads with the median and ranks only markets over $500K OI.
- Leaderboard: concentration first, profit by rank, table. Says once that the list is profitable accounts only. Return hint uses the data agent's wording.
- Method: page names, venue bases, growth and volume-share definitions, the April to July candle correction, order-book sampling, Lighter API source.
- Loaders rewritten for five pages. Docs and shots refreshed (docs/shots, 12 files; old pages' shots deleted).

## Checks run on the final build

- No horizontal page overflow at 1440, 1280, 1024 or 390 on any page or Markets view.
- No clipped table cells or truncated labels at 1440, 1280, 1024, 390 (script over every cell).
- Layout shift 0.000 on all six pages at 1440 and 390 with the font delayed 300 ms.
- 44 px targets under a coarse pointer: script found none smaller, apart from the hidden skip link.
- One accent focus ring on every tab stop; charts are tab stops.
- Reduced motion: skeletons do not pulse.

## Judgement calls to confirm

1. Overview leads with 30-day volume. The 24-hour figure is a note under it, not the hero.
2. The Calendar page is gone. Earnings live at /markets?view=earnings (14 days). Economic releases appear only in This week on Overview (next 7 days), so releases 8 or more days out are not shown anywhere.
3. Funding histogram legend reads "Below zero, shorts pay" and "Zero or above", not "Longs pay". 94 of 237 markets sit at exactly 0% and fall in the 0% to 5% band, so "Longs pay" on that bar would contradict the "36 markets where longs pay" tile. A footnote gives the count. A cleaner fix needs the data agent to split out a zero bucket.
4. The venue table shows "Lighter" below 1280 px and the full "Lighter (non-crypto markets)" from 1280 px up. The hint carries the basis at every width.
5. I removed the unused vendored DonutChart file.

## Open items

- Method's "Hour-of-week volume" entry (data agent's text) says "top 40 markets"; the page says 38 measured, with 2 left out. Consistent, but it reads oddly. Left as written.
- The cost-by-ticker outlier pin is in the code but the current snapshot has no outlier, so the shots do not show it.
- Not tested on a real phone or with a screen reader. Touch targets and focus were checked by script in headless Chromium.
- The 7-day volume and Open interest headers on the Markets table sit 2 to 10 px into their own cell padding when the sort arrow shows. Nothing overlaps; noted in case it is seen.
