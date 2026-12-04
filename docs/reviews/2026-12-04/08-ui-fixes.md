# UI review fixes (2026-12-04)

Commits: d88a1b8, 3f9b39c, cbc90ef, b65f7c7, 0ee0fd1, 3744e1a, plus the docs commit that holds this file. Typecheck, lint and `next build` pass. Checked on a production build (`next start -p 4030`) at 1440 and 390. Not deployed.

## Per item

### Bugs

1. **Cheaper-on-QFEX tallies and floors** (d88a1b8, `execution-panels.tsx`). `tally` drops a pair when either cost is a floor, at either order size. One helper, `bounded(row, size)`, decides what is a floor; it reads `cost100kLowerBound` and the new `cost10kLowerBound`. Today that leaves 9 of 10 pairs at $100k (PLTR on trade.xyz is a floor) and all 10 at $10k.
2. **Method accuracy** (cbc90ef, `method.ts`, `method/page.tsx`). The weekend study in `data/snapshot.json` is 25 markets: 23 of class `us` (QFEX's US-dollar stocks and ETFs, among them TLT, EWZ, IBIT, IGV, RSP and SPCX) and the two indices US100 and US500. The data layer picks them as the 25 with the highest 30-day volume among that class plus the two indices (`weekend.ts`). The text now says that: "Covers the 25 markets with the highest 30-day volume among stocks and ETFs quoted in US dollars and the US100 and US500 indices". It does not give an ETF count, because the snapshot does not say which markets are ETFs.
   Figures now filled from the snapshot through `{tokens}`:
   - weekend markets and weekends (`weekend.markets`, `weekend.weekends`);
   - the residual correlation and its leave-one-out low (`weekend.residualCorrelation`, `weekend.leaveOneOut.residualCorrelation`). The "sign depends on one weekend" wording shows only while the two have opposite signs; otherwise the sentence gives the range;
   - hours: top 40 (`hours.markets` plus `hours.excludedMarkets.length`), 38 measured, 28 days (`hours.from` to `hours.to`);
   - execution: reads, gap and ticker count (`execution.reads`, `readGapMs`, distinct symbols in `rows`);
   - the candle period: dates and day count (`overview.volumeNote.candleDiscrepancy`). The sentence and the limitation are left out when that field is null.
   When a section is null the page falls back to the study sizes the data layer is built to (`method.design`), and drops the sentences that quote measured values.
3. **Axis ticks** (0ee0fd1, `format.ts`). Trailing zeros are trimmed only after a decimal point: 0.5, 0.1, 0.25, 12.5; 10, 100 and 200 are unchanged.
4. **Heatmap tooltip** (0ee0fd1, `heatmap.tsx`). The tooltip has a fixed width (224px, never wider than the grid) and its left edge is clamped inside the grid in CSS. It cannot leave the viewport at hour 23 or cover the day labels at hour 0. The grid reads the cell from the pointer position, so a finger can drag along a row; an up or down drag still scrolls the page (`touch-action: pan-y`). It clears on pointer leave, on pointer cancel, on a tap outside the grid, and 2.5 s after a finger lifts.
5. **Hints on tap** (3744e1a, `hint.tsx`). Kept the Radix tooltip (same look, same hover and focus behaviour) and made it controlled: a tap opens it, a second tap closes it, a tap elsewhere or a scroll closes it. No new dependency. Table-header hints go through the same component. A sortable header with a hint sorts and shows its hint on the same tap.

### Risks

6. **Next 7 days** (3f9b39c, `this-week.tsx`). Back to `< DAYS`: today plus the next six days. The label is unchanged and now true.
7. **Calendar null** (3f9b39c). `ThisWeek` and the Earnings table take `null` and show "No data for this section". An empty calendar still shows the "none scheduled" text.
8. **Null sections** (d88a1b8). Compare no longer returns early when `share` is null: the scorecard (with dashes for the trade.xyz columns that need share data), one "No data" card where the share figures would be, and the whole Execution section still render. When `execution` is null its heading and a "No data" card show. Hours with `hours` null shows one "No data" card and still renders the weekend study.
9. **Floors in medians and KPIs** (d88a1b8). `medianCost` returns the median and whether it is a floor: it is one when a floor reading sits at or below the middle (a floor above the middle cannot move the median). KPI values and the "trade.xyz:" notes show `≥` then. In today's data no median is a floor, so the tiles read as before. The readings table marks `≥` on $10k cells too.
10. **Markets view follows the URL** (3f9b39c, `markets-board.tsx`). A small component reads `useSearchParams()` inside its own Suspense boundary and sets the view on every change. The page stays static, and the inline script still picks the view before hydration.
11. **Error pages and previews** (b65f7c7; `pageMeta` in d88a1b8).
    - `src/app/global-error.tsx` added, with its own document, font and stylesheet.
    - The 404 and error pages have an `h1` (`Empty titleAs="h1"`); the 404 has the title "Page not found · QFEX Monitor".
    - Each sub-page sets `og:title`, `og:description`, `twitter:title` and `twitter:description` through `pageMeta(title, description)` in `copy.ts`. A page that sets its own Open Graph block loses the layout's preview image, so `pageMeta` names `/opengraph-image.png` again.
12. **Charts without scripts** (3744e1a, `globals.css`, `layout.tsx`, `providers.tsx`, `draw.tsx`). The "hidden until drawn" rules apply only under `[data-js]`, which an inline script sets as the page is parsed. `Providers` sets `data-live` when the page starts. If that has not happened after 8 s, the flag comes off and the charts show as sent; `Draw` then skips the draw-in. With scripts off the flag is never set. This replaces the `<noscript>` style block. I used a script flag rather than `@media (scripting: enabled)` because the media query cannot cover a page whose scripts are enabled but never start.
13. **Single-point series** (0ee0fd1, `time-series.tsx`). A missing value leaves no key on the row.
14. **Category bar shares** (0ee0fd1, `category-bar.tsx`). Uses `sharesOf`, so the label and the titles add up to 100.
15. **Reduced motion** (3744e1a). The segmented thumb and the nav marker use `motion-reduce:transition-none`.
16. **Search** (3744e1a, `controls.tsx`). Clearing returns focus to the input. The clear button is a sibling of the input, which takes its name from `aria-label`, so the name is "Search markets" only.
17. **Shared tickers** (d88a1b8, `copy.ts`). Hours: "the {n} measured markets listed on both venues". Compare scorecard: "Off-hours share, 29 shared tickers" (the count is passed in). Compare overlap: "Top 15 shared tickers". Execution: "the top 10 shared tickers by QFEX 24-hour volume" and "tickers read".
18. **Year in dates** (0ee0fd1, `time-series.tsx`). Axis ticks use the long date once the visible range reaches 365 days. Nothing else repeats a date label today; `dateShort` itself is unchanged.
19. **Nav sheet** (3744e1a, `globals.css`). `html:has(dialog.sheet[open]) { overflow: hidden }` and `overscroll-behavior: contain` on the sheet.
20. **Nits** (3744e1a, 3f9b39c, d88a1b8). Removed, after checking each was unreferenced: `tremor/SparkChart.tsx`, the `.tip` rules, the `.draw-x` selectors (the `draw-x` keyframes stay, the recharts rules use them), and the tokens `--ease-in-out`, `--ease-hover`, `--dur-base`, `--dur-slow`, `--color-pop`. `columns` in the Markets table is memoized. The row highlight uses `:has(:focus-visible)`.

### Added after the round

21. **30-day growth picked by date** (review-pages R9; 337d3dc, then 42230cd). `changeOver(rows, key, days)` in `src/lib/format.ts` compares the latest row that has a value with the last row with a value on or before the date `days` earlier. The Compare scorecard and the venue table both use it. A missing day no longer stretches the window; a series shorter than the window gives no figure. Today's figures are unchanged (QFEX +25.1%, trade.xyz +2.3%, Ostium -21.2%; base day 3 November for all three), because the history has no gaps.
    337d3dc put the helper in `compare-panels.tsx`, which is a client module, and called it from the server page. The build stopped on `/compare` with "Attempted to call growthOver() from the server but growthOver is on the client". The follow-up moves the helper to `src/lib/format.ts`, which both sides can import.
22. **$10k floor.** Already in d88a1b8 (item 1): `bounded()` reads `cost10kLowerBound` for the $10k size, so the KPI medians, the tally, the dot plot and the table cells show `≥` and leave floors out of "cheaper on QFEX" the same way as at $100k. No row is a $10k floor in today's snapshot.

## Checks run

- Every page and the three Markets views at 1440 and 390: no console errors or warnings, no horizontal overflow, one `h1` each.
- Heatmap tooltip at hours 0 and 23, Monday and Sunday, by touch at 390 and 320 and by mouse at 1440: inside the viewport and clear of the day labels in all 15 positions.
- Hint by tap at 390: opens, closes on second tap, on a tap elsewhere and on scroll. A Markets header hint opens by tap.
- Markets: `?view=earnings` on load, the nav link back to `/markets`, a link from Overview, and Back all show the right view and the right selected option.
- Scripts off: chart marks visible. Script chunks blocked: hidden at first, visible after 8 s.
- Null states, on a throwaway build with `share`, `hours` and `calendar` forced to null in the pages (reverted before the final build): Compare, Hours, Overview and the Earnings view render as described.
- Global error page, on a throwaway build with a forced throw in `Providers` (reverted): renders styled at 1440 and 390.
- Touch targets at 390: all 44px or more on every page.

## Skipped or different from the brief

- **Commit trailer.** Commits carry `Co-Authored-By: Claude Fable 5.2`, not Opus 5.5. The session's attribution rule names the model that wrote the commit.
- **SparkChart.tsx deletion** is in d88a1b8, not in the nits commit. It was already staged when the first commit was made. The 3744e1a message says so.
- **Unused Tremor legend, slider and `onValueChange` code**: left in. It is reachable through props inside the vendored chart files, so it is not unreferenced in the sense of item 20, and cutting it would move four vendored files away from upstream.
- **Market names in Method** ("OPENAI and ANTHROPIC") are still written out. The brief asked for numbers; the names are in `hours.excludedMarkets` and `weekend.excluded` if this should follow.
- **"Top 40"** is `hours.markets + hours.excludedMarkets.length`. If an hourly candle fetch fails for a market (the build allows up to 10%), the sentence will say 39. The snapshot does not carry the design size itself.
- **`staleSections`** is not shown. The instruction was to add no text unless a section is visibly stale, and it is empty in the committed snapshot. If a live build fills a section from the committed file, the "As of" line still shows the live build time for that section.
- **Review items not in the brief** (N3 to N8, chart keyboard access, negative values in `TimeChart`): not touched.

## Seen, not changed

- At 320px the "As of" line in the page header is 317px wide and pushes the page 13px wide. The supported range starts at 375.
- A second prefetch of `/` sometimes never reports as finished in headless Chromium, which makes a "network idle" wait time out. The server answers it in about 20 ms. It also happens on pages this round did not touch.
