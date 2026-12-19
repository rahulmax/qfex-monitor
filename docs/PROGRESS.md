# Progress log

Newest last. Each entry: date, who, what changed, what's open.

## 2026-12-04 · orchestrator

- Scaffolded the repo (Next 15.5, React 19, Tailwind 4, recharts 2 with the `react-is` override).
- Wrote the data contract `src/data/types.ts` and `docs/PLAN.md`.
- Verified keyless QFEX endpoints: `/md/contracts`, `/refdata` (incl. `market_hours` per market), `/defillama/metrics`, `/candles/{ticker}?resolution=1HOUR|1DAY`, `/public/leaderboard`. Per-symbol history endpoints (`/open-interest`, `/funding`, `/taker-volume`, `/underlier`, `/symbol-long-short`) return empty 404s, so they are not used.
- Long OI always equals short OI in `/md/contracts`, so there is no long/short split to show.
- DefiLlama OI slugs: `qfex`, `trade[xyz]`, `ostium`, `lighter-robinhood-perps`, `variational`.
- Next: data agent and UI agent start in parallel.

## 2026-12-04 · ui

- Design system in `src/app/globals.css` (`@theme`): cool-tinted greys, accent `#31edc4` with a 50 to 900 ramp, periwinkle second series, five class colours in a fixed order, nine type sizes, four elevations, motion tokens. Documented in `docs/DESIGN.md`.
- Kit in `src/components/ui`: app shell (sidebar, top bar and sheet under `lg`), card, KPI tile and figure, range selector, delta chip, sortable table, gauge, bar list, category bar, legend, hint, empty and error states, skeleton, as-of, footer.
- Charts in `src/components/charts`: Tremor Raw copied and restyled, plus heatmap, dumbbell plot, paired bars, bullet, histogram, scatter and sparkline.
- All nine pages built. Every visible string is in `src/content/copy.ts` and `src/content/method.ts`.
- App extras: favicon, Open Graph image, not-found, error and loading states, a no-script fallback for chart draw-in.
- Table hover states moved to plain CSS, because compound `group-hover` variants did not pick up the pointer media query. The nav marker now measures itself when the mobile sheet opens.
- Open: pages still read a temporary fixture (`src/lib/dev-fixture.ts`, `src/lib/snapshot.ts`) because `data/snapshot.json` does not exist yet. Swap to `@/data` and delete both once it does.

## 2026-12-04 · ui, real-data pass

- Ran `buildSnapshot()` from a scratch script (read-only, output kept outside the repo) and reviewed every page on live figures at 1440, 390, 1024 and 1800. No overflow, no console errors.
- Fixed what the fixture hid: the empty currencies class showed as rows of zeros; a tiny share read 0.0%; the class donut total disagreed with the 30-day KPI; trade.xyz crushed the venue chart (now a control sets it aside); the weekend scatter was flattened by two outliers; one account flattened the profit chart; the heatmap day labels and session frame were misaligned on phones; axis labels collided on phones.
- Rules for lopsided data are written down in `docs/DESIGN.md`.
- Final screenshots are in `docs/shots/` (desktop 1440 and phone 390 for each page), taken on the live snapshot.
- Open, needs the data layer: `data/snapshot.json` and `scripts/build-snapshot.ts` do not exist, so `src/data/index.ts` fails typecheck and the build. Pages still read `src/lib/snapshot.ts` (fixture). Swap to `@/data` and delete `src/lib/dev-fixture.ts` and `src/lib/snapshot.ts` once the fallback file lands.
- Data questions passed to the data agent: class 30-day volumes sum to $12.3B against $13.8B overall; DefiLlama's QFEX open interest is about half the QFEX API figure and has gaps, so share over time (4.15%) and the headline share (7.33%) disagree; LITS funding reads -1226%.
- Checked in a scratch copy outside the repo: with a `data/snapshot.json` present, `pnpm typecheck`, `pnpm lint` and `pnpm build` pass on the fixture indirection. After the swap to `@/data`, typecheck and lint pass but the build times out: each build worker runs `buildSnapshot()` itself and four pages exceed the 60-second limit. The data layer should serve the committed snapshot during the production build.

## 2026-12-04 · data agent

Data layer is in: `src/data/**`, `scripts/**`, `data/snapshot.json` (about 195 KB). `pnpm snapshot` takes about 20 seconds. `types.ts` is unchanged. Typecheck passes for my files; the remaining typecheck errors are in the UI files.

**Conventions the contract left open**
- `share` fields (`bySession.share`, `closedShareByClass.share`) and `directionHitRate` are fractions from 0 to 1, not percent. `returnPct`, `fundingApr`, `change24h`, weekend moves and `tbill` are percent numbers. `turnover30d` is a plain ratio (1.15 means volume is 115% of OI per day).
- Funding bucket ends are -1e6 and 1e6 for the open-ended buckets. Use `label`.
- `closedShareByClass[].vol` is the volume traded while the reference market was closed (not the class total).
- Prices are rounded to 6 significant digits. Money is whole dollars.

**Sources by section**
- `overview`, `daily`: `/md/contracts` (vol24h, OI, active markets), `/defillama/metrics` (daily series, 7d and 30d windows, OI deltas). Today's partial day and leading empty days are dropped, so launch is 2026-02-26.
- `markets`: `/md/contracts` + `/refdata` (status ACTIVE only), `1DAY` candles for `vol30d`, market hours for `sessionNow`.
- `classDaily`, `classes`: `1DAY` candles for every market in refdata (active, inactive, delisted), mapped to classes: INDEX is index, COMMODITY is commodity, FX is fx, EQUITY quoted in USD is us, other EQUITY is world. Class names follow `types.ts`; there are no active fx markets today, so fx is zero.
- `share`: QFEX OI is QFEX's own daily series. trade.xyz, Ostium and Lighter Robinhood OI history is `api.llama.fi/summary/open-interest/{slug}`. Venue figures: QFEX API, Hyperliquid `metaAndAssetCtxs` (dex `xyz`, OI = openInterest x markPx), DefiLlama (Ostium, Lighter), Variational `/metadata/stats`.
- `hours`, `weekend`: `1HOUR` candles plus `market_hours` and `/market-holidays`.
- `execution`: QFEX `/md/orderbook/{ticker}` and Hyperliquid `l2Book`, 3 reads 1 second apart, median of each metric.
- `funding`: `/md/contracts` funding rates, FRED `DGS3MO` (last non-blank value).
- `traders`: `/public/leaderboard?duration=1m` (top 100 by absolute PnL over 30 days). Only the username is kept.
- `calendar`: `/calendar` for the next 14 days.

**Things the raw data gets wrong, and what I did**
1. **Non-USD markets are in local currency.** For KRW, JPY, SEK and CNY markets, `/md/contracts` volume and `open_interest_usd`, and the candles' `usdVolume`, are in the market's own currency despite the name (HYUNDAI-KRW: OI 7.71 base x 281,800 won = 2.17M, reported as "usd"). Everything is converted at today's rate from `open.er-api.com` (hard-coded fallback if it is down). History uses today's rate. These markets are tiny in dollars (class `world` is about $25k a day).
2. **QFEX's DefiLlama series includes those local-currency numbers unconverted.** On the last 7, 30 and 90 days, candle volume minus that excess matches the series to the dollar (0.00% gap). I subtract the excess from `daily` volume, which lowers the cumulative total from $37.78B to $35.64B. The same excess sits in the series' OI (about 3%): `daily.oi` is scaled by (converted OI now / unconverted OI now) = 0.97 from 2026-04-02, the first day a non-USD market traded. This is approximate for earlier days.
3. **Candle volume is about 10 times the series on 67 days, 2026-04-16 to 2026-07-24** (interleaved with days that match exactly). Turnover on those days would be 4x OI with the candle numbers and 0.4x with the series, so I treat the series as right. `classDaily` keeps the candle mix but each day is scaled to add up to that day's `daily.vol` (72 days scaled, any day where the two differ by more than 0.5%). Class 30-day volumes now add up to the headline 30-day volume. Worth asking QFEX what changed.
4. **DefiLlama's QFEX OI series is about half QFEX's own figure and has gaps** (152 of 282 days). `share.history.qfex` uses QFEX's daily OI instead.
5. `/calendar` economic events are flagged `stale: true` by the API (fetched 2026-11-29). 44 events in 14 days, so only `impact: high` are kept (39).

**Fees formula (for the Method page)**
Fee income = sum over days and classes of `volume x (maker + taker rate) x (1 - 0.1)`.
Volume is counted once and each trade has one maker and one taker, so the rate is maker plus taker, in basis points of notional.
- Low: tier 1 for every trade. Single stocks 0 + 1.5 = 1.5 bps; indices, commodities and FX 0 + 0.6 = 0.6 bps.
- High: tier 5 (the base tier) for every trade. Single stocks 5 + 10 = 15 bps; indices, commodities and FX 2 + 5 = 7 bps.
- The 10% standard trader rebate comes off both ends. FX has no listed rate and uses the index rate. Builder codes and referral shares are ignored. Source: docs.qfex.com/qfex/fees.md.
- 30 days: $1.24M to $12.9M. All time: $4.0M to $40.8M.

**Other decisions**
- Sessions: `open` is `open`; `pre_market` and `post_market` are `extended`; `weekend` is `weekend`; a weekday time no session covers is `overnight`; a weekday date in the reference market's holiday list is `holiday`. Holiday calendars: `us_equities` for US stocks and ETFs, `us_futures` for commodities and Chicago-hours indices (US100, US500), `kr`/`jp`/`cn`/`se_equities` by time zone, none for FX. An hour is classified by the session at its start in the market's own time zone (Intl, DST-aware). Window: the last 28 complete UTC days, top 40 markets by 30-day volume.
- Heatmap: New York time, average per occurrence of that hour of the week in the window, summed over the 40 markets.
- Weekend: the 25 biggest US stocks plus US100 and US500 by 30-day volume, last 12 complete weekends. Friday close = close of the 15:00 ET candle, weekend price = close of the 17:00 ET candle on Sunday, Monday price = open of the 10:00 ET candle. Skipped when Friday or Monday is a US equity holiday or candles are missing. Result: 284 points, direction hit rate 58.0%, correlation 0.61, median gap 1.33 points.
- Variational: non-crypto listings are picked by name (company or ETF suffixes, "Swap on ... Index", plus a short list of metals and energy tickers; names with Zcash, Bitcoin and the like excluded). OI per listing is the average of the long and short sides, in US dollars as the API reports them, summed. Not all names are certain, so treat the figure as an estimate. Result: about $151M OI.
- trade.xyz overlap: symbols match by name, plus aliases US100 to XYZ100, US500 to SP500, BRENT to BRENTOIL, SKHYNIX to SKHX, SAMSUNG to SMSN. Every pair must agree on price within 10%. NIKKEI to JP225 failed that test (ratio 0.002, different units) and is excluded. KOSPI (xyz lists KR200), HSI, TAIEX and the QFEX ETF-style indices (XLF, UVXY and so on) have no verified twin. 84 active QFEX markets match; the top 15 by QFEX volume go in `overlap`.
- Execution fees: QFEX taker fee is the lowest tier (1.5 bps stocks, 0.6 bps indices) on the products named on the fee page, otherwise the base tier (10 bps stocks, 5 bps others). trade.xyz taker fee is an estimate: 4.5 bps base rate x 2 at the default deployer fee scale of 1.0, x 0.1 when growth mode is on (all xyz markets we read) = 0.9 bps. The 2x rule is my reading of Hyperliquid's fee docs and not confirmed against a real fill, so treat 0.9 as an estimate. Cost = average fill against mid, walking the asks, plus the taker fee. Depth is dollars within 10 bps of mid, both sides.
- Ostium's DefiLlama OI falls from about $251M on launch day to $7.2M now. I did not check whether that is real or a change in what DefiLlama counts.
- `index.ts` returns the committed snapshot during `next build` (`NEXT_PHASE=phase-production-build`), so build workers do not each run a live build.

**Open**
- Run `pnpm snapshot` and commit `data/snapshot.json` whenever the live numbers should refresh the fallback.

### 2026-12-04 · data agent, follow-up to UI review
- Class 30-day vs headline gap: fixed. Cause was the 10x candle days and local-currency excess described above; `classDaily` now adds up to `daily.vol` each day.
- Share history: QFEX line is QFEX's own `/defillama/metrics` OI (281 of 282 days). That series is one-sided: it matches `open_interest_usd` (one-sided, long = short) to within the FX excess. trade.xyz's DefiLlama OI also matches Hyperliquid's one-sided OI (4.41B vs 4.26B). DefiLlama's own QFEX series is half of QFEX's figure, so it is not used. All venues are one-sided; Variational is the average of its long and short sides.
- LITS funding: -0.00003 per 60 minutes = -26% a year today. The -1226% was a stale fixture, not a units bug. The lowest rate now is NATGAS at -114%.
- No active FX markets: confirmed (AUD, USD-JPY, USD-CAD inactive; EUR, GBP delisted).
- Leaderboard rows with end equity 0 or tiny start equity are real API values (accounts that withdrew, or opened with a few dollars). Left as is.
- Earnings dated before today (UTC) are dropped.
- `pnpm typecheck` and `pnpm lint` pass. `pnpm build` currently fails with `no direct app page entry found for /icon.svg`, which is in `src/app` (UI side), not the data layer.

### 2026-12-04 · data agent, OI correction
QFEX reports OI two-sided; we halve it to match DefiLlama and the other venues. This corrects my earlier notes above that called `open_interest_usd` and the `/defillama/metrics` OI one-sided: in `/md/contracts`, `open_interest` is long plus short (summed `open_interest_usd` is exactly 2x `long_open_interest_usd`), and `openInterestAtEndUSD` is two-sided as well. DefiLlama's own QFEX series is half of it because it is one-sided, so it was never "wrong".
- `Market.oi` is `long_open_interest_usd` (converted for non-USD markets). `daily[].oi` and `share.history.qfex` are `openInterestAtEndUSD / 2`.
- Everything derived follows: `overview.oi`, `oi7dAgo`, `oi30dAgo`, `turnover30d`, `classes[].oi`, venue `rwaOi`, `overlap.qfexOi`, funding OI weights, calendar `oi`.
- trade.xyz (Hyperliquid `openInterest` x mark) is one-sided. Variational is the average of long and short. Ostium and Lighter come from DefiLlama, one-sided.
- New numbers: OI $184.3M, turnover30d 2.30, QFEX is 3.88% of the OI tracked across the five venues.

## 2026-12-04 · ui, swap to live data and polish pass

- Swap done. Every page and the layout read `getSnapshot` from `@/data`. `src/lib/dev-fixture.ts` and `src/lib/snapshot.ts` are deleted. `pnpm typecheck`, `pnpm lint` and `pnpm build` pass (14 static pages).
- `src/app/layout.tsx` sets `revalidate = 3600`. The data layer returns the committed snapshot during the build, so nothing registered a revalidate time and the pages would have stayed frozen at the build snapshot.
- Execution now compares order-book cost by default (cost minus the taker fee read for the market). A "Cost basis" control adds the fee and names the tiers. The medians, the "Cheaper on QFEX" count, the plot and its footnote all follow it. The table shows book cost, fee and cost with fee side by side. On this snapshot QFEX is cheaper on 3 of 10 tickers at $10k and 2 of 9 at $100k on book cost; with fees, fewer. One thin book (PLTR, 54.8 bps) is pinned to the end of the plot's scale and drawn hollow.
- Overview fees tile shows the low end as "$1.24M+" with the high end beside it and the basis in a hint.
- Capped bars: the body now fades from the cap to the baseline instead of a flat 30%, on every capped bar in the kit. The sparkline cap is a fixed 2px.
- Rows: hollow tiles on Market share carry a 30-day trend, the largest venue and rank pips; the overlap card shows ten tickers; a footnote that repeated its lede is gone. Around the clock uses larger class gauges and its daily chart grows to its neighbour's height. Funding adds average funding by asset class. Traders adds the median and last-ranked account.
- Sidebar: the "As of" block is anchored to the bottom of the viewport-high sticky column. It looked mid-height only in full-page screenshots, which are taller than a viewport. The new shots grow the viewport to the page first.
- Motion, measured in a production build with Playwright: the staggered entrance and chart draw-in play once, on the first page of a visit (15 cards, done in about 1.3s). A later page runs one 160ms fade with no stagger and no chart draw-in. A range change runs only the segmented thumb (220ms). A basis toggle re-settles only the changed digits in 200ms. The loading skeleton is held back 240ms so a fast page never flashes it.
- Screenshots in `docs/shots/` retaken on the committed snapshot at 1440 and 390. Also checked at 1024 and 1800: no overflow, no console errors.
- Open, data side: when the QFEX API returns 500, the live build fails and the fallback is served. During this pass `api.qfex.com/md/contracts` returned 500 for a while, so the review ran on the committed snapshot through `pnpm build && pnpm start`.
- Left as is: the 90-day bars are hairline-thin on phones; the "10" and "15 bps" axis labels sit close on the phone cost plot; the venue chart defaults to all venues, which flattens everyone but trade.xyz until the control sets it aside.
- Follow-up, same day: the share-over-time footnote that explained a gap between the series and the headline figure is removed, since QFEX's line now comes from QFEX's own API. The venue chart's source line says so ("QFEX from its own API, the others from DefiLlama"), and the Method source table matches. `pnpm dev` re-tested after the data layer's back-off fix: the first request took 26s while the live build ran, every later page under a second.

## 2026-12-04 · copy pass (Antigravity, Orchestrator (Argon))

- Rewrote 184 strings in `src/content/copy.ts` and `src/content/method.ts` in MDN/MSDN reference style with Basecamp microcopy. Keys, types and placeholders unchanged.
- Terminology: "open interest" in prose (never "OI"), "perpetual futures", "reference market", "regular hours" / "extended hours" / "overnight" / "weekend" / "off-hours". "Around the clock" is now "Trading hours" (route stays `/hours`). US spelling ("annualized").
- Orchestrator review: checked every method string against this log (fee tiers, execution fees, weekend method, sessions). Changed the fees hint from "tier 1" to "the lowest fee tier" so it can't be misread.
- typecheck, lint and build pass.

## 2026-12-04 · ui, layout check after the copy pass

- Reshot all nine pages at 1440 and 390 (and 1024) on a production build with the new strings. No overflow, no truncation, no console errors.
- Card headers: a longer lede pushed the control under it (venue chart, cost plot). The title block now shrinks and wraps beside the control, and the control only drops below when under about 190px is left for the text.
- Compound words no longer split at the hyphen when a line wraps ("T-bill", "30-day", "non-crypto", "top-ranked"). `unbroken()` in `src/lib/format.ts` swaps in a non-breaking hyphen for card ledes, footnotes and tile notes. The copy files are untouched.
- Ledes, footnotes and tile notes use `text-wrap: pretty`, so a last line is not a single word.
- Weekend card: the four stats share a baseline when a label takes two lines.
- No copy was changed. Left as is, and not new: on phones two tile labels take two lines beside a one-line neighbour ("Combined profit and loss", "Markets where longs pay"), so their figures sit a line lower.

## 2026-12-04 · orchestrator, deploy

- Live build budget raised to 100 s and `maxDuration = 120` set in the root layout: a full live build took 41 s locally, so the old 25 s budget would have kept the site on the committed snapshot.
- Deployed to Vercel (project rmax/qfex-monitor) with the CLI: https://qfex-monitor.vercel.app. All nine routes return 200.
- Open: confirm the first hourly ISR refresh replaces the build-time snapshot (the "As of" time should move). trade.xyz taker fee (0.9 bps) and the fees range are estimates. Ask QFEX about candle vs daily-series volume from 16 Apr to 24 Jul. Ostium's DefiLlama OI drop is unexplained.

## 2026-12-04 · ui, readability pass

- Numbers are one string at one size, weight and colour. `Figure` takes a formatted string ("$184M", "1.8 bps", "−5.56 pts"); the split helpers (`usdParts`, `pctParts`, `usdRangeParts`, the local `bpsParts`) and the `fig-prefix` / `fig-minor` styles are gone. Standalone figures use proportional digits at 0 tracking (`.fig`); columns keep tabular digits (`.num`). The hero stays 44px from `sm` up and is 32px on phones; tiles stay 24px, 32px from `sm`.
- Text tokens lifted: `ink-2` 7.8 to 9.4:1, `ink-3` 5.3 to 6.7:1, `ink-4` 3.0 to 4.7:1 on a card. `line` and `line-strong` are a step lighter, so table rows and list dividers separate. The 11px step is removed; nothing is set below 12px.
- Paired bars (order-book depth, shared tickers): hairline between rows, venue name at the start of each bar, value at the end in 13px, even body instead of the fade. The cards' legends are removed since every bar is named.
- Horizontal bars (bar lists, bullet) have an even body. Vertical bars keep a fade but end at 28% instead of 14%, so their feet show.
- Nav: the accent bar on the active item is removed. The raised fill, ink text and accent icon mark the page.
- Tooltips and hints are 13px with `ink` values; the hint icon is `ink-3`. Rank numbers and "paused" are `ink-3`.
- Phone heatmap: cells are taller than wide, so the day labels fit at 12px without touching. Phone cost plot: the "10" tick is hidden so it no longer runs into "15 bps".
- `docs/DESIGN.md` has the number rule, the contrast rule, the 12px floor, the bar rule and the nav rule. Shots refreshed for all nine pages at 1440 and 390. typecheck, lint and build pass. Not deployed.

## 2026-12-04 · data, accuracy fixes and new data

Contract changes are additive (`src/data/types.ts`, `scripts/snapshot-schema.ts`). Live build 31 to 35 s (`diagnostics.buildSeconds`), snapshot 263 KB.

Fixes
- Funding: APR = hourly rate x funding hours per week x 52.18, from `/funding-schedules` (US stocks 120 h/week, no schedule = 168). `fundingHoursPerWeek`, `fundingPaused`. Paused markets show the last rate from while funding ran (from `/funding/{symbol}`), never 0%. OI-weighted average -1.23% to -4.08% (partly a fresher snapshot).
- Weekend vs Monday: pre-IPO names excluded (`excluded`), `weekends`, `perWeekend`, `slope`/`intercept`, `leaveOneOut` ranges. The Sunday time already matched the Method page (18:00 ET, close of the 17:00 candle); now stated in `sundayTime`.
- Market share: Ostium halved (DefiLlama adds both sides). Lighter now from Lighter's own API, classified by symbol, `open_interest_usd` halved (two-sided); crypto OI excluded ($239M). Lighter and Variational are not in the history (`inHistory`, `historyNote`). Rule for gold tokens and crypto-linked stocks in `classificationRule`. `historyLatestQfexShare` (4.1%, last complete day, 3 venues) vs `headlineQfexShare` (3.95%, live, 5 venues) are separate labelled fields.
- Prices: `price` is always USD; `localPrice` is the market's own currency.
- Depth: Hyperliquid books re-read with `nSigFigs` when 20 levels stop short of 10 bps. Still short: `depthLowerBound`, `cost100kLowerBound` instead of null. QFEX's book has no depth parameter.
- Fee basis: QFEX tier 5 (10 bps stocks, 5 bps others), trade.xyz 0.9 bps growth / 9 bps standard; `execution.feeBasis`.
- Traders: `returnPctBasis`, `profitableOnly`.
- Cumulative volume: the local-currency excess is now removed on all days (on 10x candle days it is scaled down first). $35.636B to $35.600B. `volumeNote.candleDiscrepancy` (2026-04-16 to 2026-07-24, 67 days).
- Sessions: each hourly candle is split into 5-minute slices; pre-IPO markets have `sessionNow: null` and are out of off-hours share (`excludedMarkets`). Early closes are not in QFEX's calendar, so not handled.
- OI deltas: series to series (`oiSeriesLatest`, `oiChange7dPct`, `oiChange30dPct`); `oi` stays the live headline.
- Calendar: high impact AND FOMC/CPI/NFP/central-bank only (39 to 14 economic rows). `calendarMeta` has `stale` and `fetchedAt` (feed stale since 2026-11-29).
- Class mix: `volShare30dPct`, `oiSharePct`, largest remainder, sum to 100.0.

New data
- `share.xyzVolume`: daily QFEX vs trade.xyz volume (all 104 trade.xyz markets, USD = base volume x close), 7d/30d/prior-30d QFEX share (12.1% / 10.1% / 11.6%).
- `hours.vsXyz`: off-hours share on the shared tickers, same window and session logic (QFEX 17.6%, trade.xyz 36.3%).
- `overview.growth` (WoW, MoM for volume, OI, active markets, fees), `overview.concentration`, `daily[].vol7dAvg`, per market `oiShare`, `vol7dChange`, `firstTraded`, `listings` (market count over time).
- Execution: `closedAtSampleShare`, per-row `session`, `readGapMs`.

Not built, and why: hourly spread/depth time series (needs a sampler that stores history; no store in this app), trader counts (no public source), liquidations (no public source), per-market OI history (QFEX per-symbol history endpoints return empty).

## 2026-12-04 · ui, loaders and surface polish

No change to page structure, widget order, data or copy. No text added. No single-sided borders added.

Loading
- Found the layout shift: the loading shell is in every prerendered page, and when it paints before the content the footer shows above the fold, then jumps. Measured with the stream paused 600ms: 0.105 on Method, 0.085 on Overview (old build). Now 0.000 on all nine pages. It was not the "On this page" rail.
- Each route has its own `loading.tsx` in the page's real grid, at least one screen tall. The Overview moved into `src/app/(overview)/` (same URL), because a root `loading.tsx` is the outer placeholder for every route and showed the Overview's shape on all of them.
- `src/components/ui/skeleton.tsx` rewritten: `Bone`, `SkeletonPage`, `HeaderBones`, `KpiBones`, `CardBones`, `PlotGhost`, `PlotBones`, `RingBones`, `TableBones`, `BarListBones`, `HeatBones`, `CalendarBones`, `TextBones`. Held back 240ms, opacity pulse (1.6s), still under reduced motion. The moving sheen is gone.
- Inside a loaded page: time and bar charts show a gridline ghost until recharts has measured itself; the donut a thin ring; split bars their track; heatmap cells their wells.
- KPI figures: the gap was the settle animation trailing the card, not missing data. The first character now leaves 20ms after its card (was 80ms), 18ms apart (was 24ms), 380ms (was 420ms). No bar in the tile itself: with a 240ms hold it could only ever flash.
- `NavProgress`: a 2px accent bar at the top, shown only if a page takes longer than 150ms after a click. No library; transform and opacity only.

Surface
- Page: a 4% accent wash from the top. Lead tile on Overview and Market share: `surface-hero` (accent wash behind the figure, accent tint in the shadow).
- Hover, fine pointers only: KPI tiles and the lead tile go up one elevation step (`lift`, 120ms, nothing moves); bar-list rows get a raised fill behind them (`row-lift`).
- Lead figure on Overview ($519M) and Market share (3.88%) counts up in 600ms, once, only if it is still fading in when the script arrives.
- A lone accent line or area has a faint halo; area fill is 36% at the line (was 30%) with a longer tail. The hover crosshair and dot were already there.
- Segmented thumb has a brighter top edge. The current nav icon has a faint halo. The busiest heatmap cell has a hairline and a soft halo.
- Donut segments already had 2px gaps; unchanged.
- `docs/DESIGN.md`: Loading section, elevation and hover rules, the rationed-glow rule (replaces "no glow"), the no-single-sided-borders rule. Shots refreshed for all nine pages at 1440 and 390. typecheck, lint and build pass. Not deployed.

## 2026-12-04 · ui, six pages and the review fixes

Structure
- Nine pages down to six: Overview, Around the clock, Compare (Market share + Execution), Markets (with Funding and Earnings views), Leaderboard (was Traders), Method. `/share`, `/execution`, `/funding`, `/traders`, `/calendar` redirect permanently (`next.config.ts`). OG image and not-found unchanged and working.
- Overview: 30-day volume (lead, with the last 24 hours as a note), open interest, volume since launch, estimated fees, each with month-on-month growth. Off-hours callout linking to Around the clock. Range control in an "Over time" heading above the charts it drives. Daily volume with a 7-day average line, open interest, class stack, class mix as a bar list (the donut is gone; active markets and the under-$1M count are its footnote), top markets as one table by volume or open interest, then This week (earnings plus the main economic releases, replacing the Calendar page).
- Around the clock: off-hours share with the trade.xyz benchmark on shared tickers, the share over time (trailing 7 days, QFEX and trade.xyz), sessions with the class split folded in, the hour grid, weekend vs Monday with leave-one-out ranges, slope and sample size, and hit rate by weekend.
- Compare: share and growth tiles; QFEX share over time on its own scale (open interest or volume); venue lines and QFEX vs trade.xyz volume, indexed by default; a venue table; shared tickers sorted by QFEX share; execution tiles with when the books were read and how many tickers were closed; depth capped at six rows with lower bounds marked; cost by ticker with the outlier pinned; detail table collapsed.
- Markets: summary strip (count, volume, open interest, top-10 share, markets under $1M, class split), then one control for All markets, Funding, Earnings. The table has OI share and 7-day volume change, prices always in US dollars, "Paused" funding, "No reference market" for pre-IPO names. Funding leads with the median, colours below-zero bands coral, and ranks only markets over $500K with funding running.
- Leaderboard: combined profit with concentration first, profit by rank, then the table. Says once that the list is profitable accounts only. Return is described as QFEX's own figure.
- Method: page names updated; new entries for growth and averages and for volume next to trade.xyz; each venue's open-interest basis; the April to July candle correction; how order books are sampled; Lighter API in sources.

UX fixes
- Tables at page height with viewport-sticky headers, pinned first column and right-edge fade when wider than the card, clearer sort state. Fixed a phone-width page overflow caused by screen-reader text escaping the table scroller.
- 44px targets under a coarse pointer for the brand link, header hints, search fields, Method contents and source links, on top of the earlier set. One accent focus ring; charts take focus on their plot.
- Hollow cards closed: charts fill their row, leaderboard concentration is a bar list, the funding block has by-class averages.
- Shares that sum to 100 everywhere (`sharesOf`); a real share under 0.1% reads `<0.1%`.
- The funding histogram draws markets at exactly 0% as a grey bar of their own (the data layer's zero bucket), with a legend of shorts pay, zero, longs pay. The bars above zero now add up to the "longs pay" tile.
- Layout shift 0.000 on all six pages at 1440 and 390 (font delayed 300ms). The one shift found (0.009 on Around the clock, a header line that wrapped when the font arrived) was removed by moving the excluded-markets note to the sessions card.

Loaders: new skeletons for Overview, Around the clock, Compare, Markets and Leaderboard; `SectionBones` added, `CalendarBones` removed.

Docs: `docs/DESIGN.md` gains Pages, Tables, Touch and keyboard. Shots refreshed for all six pages at 1440 and 390; shots of removed pages deleted. typecheck, lint and build pass. Not deployed.

## 2026-12-04 · data, fix round 2 (verification)

- trade.xyz volume: Hyperliquid requests now retry with backoff (7 tries from 0.5 s) at concurrency 3; one failed market means `xyzVolume` is null, never a partial total. `markets` is the live market count (128). QFEX share of QFEX+trade.xyz volume: 7d 12.1% to 10.0%, 30d 10.1% to 9.1%, prior 30d 11.6% to 10.9%. The same rule applies to `hours.vsXyz`.
- Lighter is one venue, the sum of its mainnet and Robinhood-chain instances (`api.rh.lighter.xyz`), non-crypto only, with USO, SLV, SGOV, USAR and 11 more symbols added. $119M to $231M. QFEX is now rank 3 of 5; headline share 3.95% to 3.86%.
- Candle-based local-currency excess is scaled by series / candle volume on every 10x day. Cumulative volume $35.600B to $35.700B. The candle discrepancy note moved from the fees entry to the Volume entry.
- Calendar filter by name (NFP, US CPI/PCE, FOMC, central-bank rate decisions). 14 to 10 economic rows.
- Weekend: `leaveOneOut.slope` (0.59 to 1.89), `residualCorrelation` (0.27 all weekends; -0.16 to 0.38 leaving one out), `leaveOneOut.residualCorrelation`.
- Funding buckets use the unrounded rate.
- Execution: a failed aggregated book now drops that read after retries instead of flagging a lower bound.
- `vol7dChange` is null when the earlier week had under $250K of volume (89 markets).
- Method: sessions paragraph matches the 5-minute split; depth says grouped books are approximate; share entry notes Variational's long side ($199M) would rank above QFEX.
- Build time 55.6 s when Hyperliquid's rate limit is fresh; back-to-back builds within a minute hit 429s and take much longer, so run snapshots a few minutes apart.

## 2026-12-04 · data, section caches

- `src/data/cache.ts`: `cachedSection` wraps history-only fetches in `unstable_cache` (6 h, keyed by UTC day so each new day refreshes): QFEX daily candles per ticker, QFEX hourly candles for hours and weekend per ticker, trade.xyz daily volume totals, trade.xyz hourly candles per ticker. A throw is never cached; the section then falls back to null as before. Outside Next (the snapshot script) it is an in-process map; `SNAPSHOT_RUNS=2 pnpm snapshot` times a cold then a warm build.
- Measured: cold 49.7 s, warm 25.7 s (script, in-memory cache). Not yet verified inside the Next runtime (nested `unstable_cache` inside the hourly snapshot cache); check the first live refresh on a deploy.
- `getSnapshot` keeps the committed share, `hours.vsXyz` and `execution` if a live build lacks trade.xyz data; `pnpm snapshot` refuses to write an incomplete file; `headlineQfexShare` is null without trade.xyz.

## 2026-12-04 · ui, fix round 2 (verification)

- Compare opens with a scorecard, "QFEX next to trade.xyz": 30-day open interest growth, 30-day volume growth, 30-day volume, open interest, median spread, median $10k cost, off-hours share on shared tickers, listed markets. The venue ahead on each line sits in a raised cell. QFEX leads on open interest growth and listed markets; trade.xyz on the other six. Hidden when trade.xyz has no data.
- Around the clock: the hero is the same-ticker comparison (QFEX 17.6%, trade.xyz 36.3%) as two figures on one scale; the all-markets 24.0% and off-hours volume sit under it with a small gauge. The trend fills its card, so the hero's gap is gone.
- Open interest tiles (Overview, Compare): the change is labelled as a change in day-end close and shows the latest close and its day; the hint gives both closes.
- Fees tile: "$1.24M+" (low estimate), high estimate and basis in the hint, change of the low estimate (`growth.feesLow`).
- Weekend: slope with its leave-one-out range (1.65, 0.59 to 1.89). One-line footnotes on the weekend card and the heatmap; the sample-size caveat stays. Compare footnotes cut to one line; fee rates, classification and the spread definition are on Method (spread and its formula added to the Execution cost entry).
- Markets: top 50 of the current sort by default with "Show all 237" / "Show top 50"; an "OI over $1M" chip (35 markets). A search is never cut short.
- Hollow cards: the off-hours hero, the funding Distribution (`Histogram fill`), "Volume: QFEX and trade.xyz" (`TimeChart fill`), and the hour grid, which now shares its card's height on wide screens.
- One accent focus ring from the first frame on nav, controls and sort headers (outline colour set on every element). Wrapped chips keep 44px targets (12px row gap under a finger); measured 44px effective on all six Markets chips at 390.
- Footer: top rule removed.
- `/calendar` and `/execution` land on their anchor about 200ms after load (was 2.5 s or never): an inline script scrolls once the streamed content is in place.
- Loaders, proved on a production build: with every route request held 2.5 s, the progress bar is on screen from 150ms after a click until the page arrives; on a full load at 150 kbit/s with styles cached, the skeleton is on screen before the content on Markets, Around the clock and Compare. The idle bar is `visibility: hidden`. A skeleton does not show on client navigation, by design: the old page stays and the bar covers the wait.
- Skeletons for the scorecard and the new hero.
- Leaderboard header: the window and the profitable-only note are two lines of their own. Run together they wrapped at a point that moved when Inter arrived (layout shift 0.0097 at 1440). Now 0 at 390, 1024, 1280, 1440 and 1728; the placeholder header has two lines to match. Layout shift is 0.0001 or less on all six pages at 1440 and 390.
- The files this round touched were first formatted with the repo's prettier config in a commit of their own, so the feature commits read cleanly.
- Shots refreshed for all six pages at 1440 and 390. No horizontal overflow at 390, 768, 1024, 1280, 1440 or 1728. typecheck, lint and build pass. Not deployed.

## 2026-12-04 · ui, last round before deploy

- Touch targets: the hint button's pad was covered by the figure under it (39px effective on the Overview fees tile and the Compare open interest tile); it now sits one layer up and measures 44px. Sort headers were 40px because the header strip clips their pad; header cells are 44px under a coarse pointer, and the table placeholder matches. Every button, link, radio and input on all six pages and the three Markets views measures 44px or more at 390, hit-tested after scrolling each into view.
- The wrapped "Indices" chip could not be reproduced below 44px at 320 to 1024. At 390 by 844 it sits at y 814 to 846, across the bottom edge of the first screen, which cuts a hit-test taken without scrolling to about 38px. No change made.
- Rules removed above "All markets" on the Overview table card and above "Show all" under the Markets table.
- Scorecard key: the empty pill is now a sample cell reading "Ahead", same fill and weight as the leading cells.
- Shots refreshed for Overview, Compare and Markets. typecheck, lint and build pass. Not deployed.


## 2026-12-04, 08:55 UTC · Orchestrator: review fixes deployed

- Deployed cd84449 to https://qfex-monitor.vercel.app. Six pages and the API checks return 200, the five old routes return 308 to their new homes, and unknown paths return 404.
- Final verification ran on a local production build. Core numbers: all items fixed. Derived numbers: all items fixed. UX: no console errors, no overflow, layout shift at most 0.0002. The last UI nits were fixed in cd84449.
- Still open:
  - Confirm the first hourly live refresh on Vercel. It should move "As of" past 08:15 UTC and must not log "[snapshot] live build failed". This is the first run of the nested section caches in the Next runtime.
  - Ask QFEX two questions: which source is right for the April to July volume (candles run 10x the daily series), and whether ETFs are charged at the single-stock fee.
  - Spread and depth over time, per-market OI history, and a new-listings timeline need stored history. That needs a storage decision first.

## 2026-12-04, 10:00 UTC · Orchestrator: live refresh confirmed

- The first hourly live refresh on Vercel ran at 09:57 UTC. All six pages moved from "As of 08:15" to "As of 09:57".
- The refresh was complete, not a fallback: trade.xyz OI ($4.14B), rank 3 of 5, a new order-book read (median spread 1.5 vs 1.0 bps) and the T-bill (4.33%) were all present.
- The deployment logs from the last 2 hours have no errors or warnings: no "[snapshot] live build failed" and no cache-size errors.

- 2026-12-04 (data): code-review fix round. Holiday window, honest headline share, per-section deadlines, `staleSections`, shared trade.xyz fetch, HL slot cap, date-based windows, `cost10kLowerBound`. See docs/reviews/2026-12-04/08-data-fixes.md.

## 2026-12-04 · ui, code-review fix round

Per-item detail is in docs/reviews/2026-12-04/08-ui-fixes.md.

- Execution: "cheaper on QFEX" leaves out any ticker where either cost is a floor (9 of 10 at $100k today); medians and KPIs show `≥` when the median itself is a floor; the new `cost10kLowerBound` is honoured.
- Method: the weekend study is described as it is built (the 25 largest among US-dollar stocks and ETFs and the two US indices). Study sizes, windows, the candle period and the residual correlations are filled from the snapshot.
- Missing data: Compare renders without `share`, Hours without `hours`, and a calendar that could not be read says so. "This week" is today plus six days again.
- Heatmap tooltip stays inside the grid at both edges and follows a finger. Hints open on tap. The Markets view follows the address on every navigation.
- Charts show with scripts off, and after 8 s if the page never starts. Reduced motion covers the segmented thumb and the nav marker. The nav sheet locks the page behind it. Clearing the search keeps focus.
- `global-error.tsx` added; the 404 and error pages have an `h1`, the 404 has its own title, and each page has its own preview title and description (with the preview image).
- Axis ticks without trailing zeros, the year on axes past 365 days, single-point series draw, category bar shares add up to 100.
- Shared-ticker labels say which set they count (29 on Hours, top 15 on Compare, 10 read in Execution).
- Removed unreferenced code: SparkChart, `.tip` and `.draw-x` rules, five tokens.
- Shots refreshed for all six pages at 1440 and 390. typecheck, lint and build pass. Not deployed.
- Added after the round: the 30-day open interest growth on Compare (scorecard and venue table) picks its base point by date, with `changeOver` in `src/lib/format.ts`. The first version of this (337d3dc) called a client-module function from the server page and stopped the build on `/compare`; the helper now lives in `src/lib`. Figures unchanged today. `staleSections` is not shown.

- 2026-12-04 (data): /design reference page (colour, chart colour, type, space, motion, 15 component specimens, states and pictograms), values read from globals.css at build time. See docs/reviews/2026-12-04/09-design-page.md.
## 2026-12-04 · ui, pictograms, sort icon, states

Detail is in docs/reviews/2026-12-04/09-pictograms-states.md.

- Sort icon: the idle icon is `ArrowUpDown`, tuned to the active arrow (9 by 8px of ink at a 1.38px line, against 8.2 by 8.2 at 1.46). Both sit in one 14px slot, so a header no longer grows 2px when its sort toggles.
- Pictograms: `@carbon/pictograms-react` 11.114.0 (Apache-2.0), pinned, install script off. Eight cards with a literal subject carry one, top right, 40px (32px on a phone), `grey-500`, hidden from readers: This week, Upcoming earnings, off-hours share, Volume by hour of the week, the scorecard, Tracked venues, the leaderboard's lead tile, Funding rate vs risk-free rate. Card marks are drawn on the server.
- States: `Empty` is one family with a `kind` (`unavailable`, `none`, `search`, `error`, `notFound`) and a `size` (`card`, `page`). Each kind brings its pictogram and default words. The error page, the global error page, the 404, empty charts, both table searches and every null section use it. The leaderboard's no-match state has its own words.
- Loading: the skeleton pulse travels down the page, 90ms per block of the grid. Still under reduced motion.
- First Load JS, same machine, before and after: Overview 291 to 296 kB, Compare 288 to 293, Trading hours 283 to 288, Leaderboard 279 to 283, Markets 160 to 165, Method 123 to 122. The 5 kB is the five state marks and Carbon's icon wrapper, which client components need.
- DESIGN.md: new Pictograms and Empty and error states sections; Tables, Motion and Loading updated.
- Shots refreshed for all six pages at 1440 and 390, plus `sort-icon-before/after.png` and `card-pictogram-before/after.png`. typecheck, lint and build pass. Not deployed.
- Added after the merge of `/design`: its text moved from `copy.ts` to `src/content/design.ts`. In `copy.ts` it shipped to every page (about 3 kB each: Overview 299 kB, Method 126). Now only `/design` loads it, and the other pages are back to 296, 293, 288, 283, 165 and 122 kB. The footer label is `site.designLink`.

## 2026-12-04 · ui, pictograms on tiles and chart cards

- Marks now sit on KPI tiles (Overview, Execution, Funding), the off-hours band and the chart cards with no control in their header. 17 new marks in `card-pictograms.ts`, 25 in all, each named for what it pictures; no mark repeats on a page. The table of which mark sits where is in DESIGN.md, Pictograms.
- One size, 32px, on cards and tiles (cards were 40px). A card's mark is centred on the title line and only the title makes room for it, so a lede keeps its full width. The earlier rule, the whole header giving up 56px, wrapped the lede on Funding rate vs risk-free rate and would have wrapped it on three of the newly marked cards at 1440, putting Open interest out of line with Daily volume.
- `Kpi` has a `pictogram` slot. The mark shows when the tile is at least 260px wide (container query), which is every two-up row from 640px and every four-up row from 1416px. Between 1280 and 1415px and on a phone the tiles keep their labels on the lines they had and show no mark.
- Legends moved out of the header into the summary row on Daily volume, the funding Distribution and Profit and loss by rank. A card with a control in its header keeps the control and has no mark. The off-hours band's "Trading hours" link sits bottom right from `lg`, clear of the mark.
- First Load JS is unchanged on every page (Overview 296 kB, Compare 293, Trading hours 288, Leaderboard 284, Markets 165, Method 123). The marks are in the HTML: gzipped, Overview 71.4 to 77.9 kB, Compare 41.8 to 47.7, Markets 70.4 to 73.7, Trading hours 31.2 to 32.7, Leaderboard 22.6 to 22.9.
- No title, lede or KPI label wraps differently at 1440, 1280, 1024, 768, 390 or 375. Shots refreshed for Overview, Trading hours, Compare, Leaderboard and `/design`; new `markets-funding-desktop/mobile.png` and `kpi-pictograms.png`. typecheck, lint and build pass. Not deployed.

## 2026-12-04 · ui, engraved pictograms, equal inset

- Card and tile marks look cut into the surface: a groove darker than the card (`--engrave-groove`), a 1px lit wall under it and a half-pixel shaded wall over it, light from above. One utility, `engraved`; plain line under forced colours or `prefers-contrast: more`. State marks stay a plain `grey-500` line: they stand where content would be, some sit on the page background, and fine detail breaks up as a groove.
- Equal inset: the ink of every mark is the card's padding from the top edge and from the right edge (24px, 16px below `sm`). `CardMark` (new, in `card-pictograms.ts`) crops each drawing to its ink box, so the element's box is the ink's box and one rule places all 25. Measured on 86 marks at 1440, 1024 and 390: top and right differ by 0.01px at most.
- The marks are 28px for the 32-unit drawing (they were 32px). At that size the ink ends 6px above the lede's capitals, so the lede still keeps its full width; at 32px it would not. The title's reserve went from 48px to 40px. The KPI hide rule is unchanged (260px).
- `/design`: the Card and Kpi samples carry a mark, so the page shows the engraving in place. The pictogram grid stays plain, as a catalogue.
- First Load JS unchanged on every page (Overview 296 kB, Compare 293, Trading hours 288, Leaderboard 284, Markets 165, /design 296, Method 123). No title, lede or KPI label wraps differently at 1440, 1280, 1024, 768, 390 or 375. Shots refreshed; new `pictogram-engraved.png`. typecheck, lint and build pass. Not deployed.

## 2026-12-04 · ui, pictograms larger, heavier and easier to see

- The marks were not seen at 28px. They are now 36px for the 32-unit drawing, with the line doubled (a stroke on top of the filled outline: 1.6px on screen, 1.4px on six fine drawings whose gaps would close) and a stronger engraving: solid groove `hsl(210 16% 6%)`, lit wall 0.14 to 0.24, shaded wall 0.5 to 0.55. A lighter fill was tried and read fainter than the dark groove.
- Equal inset holds with the stroke: the crop takes in half the stroke on each side. The box is now a whole number of pixels, anchored at the ink's top right, because a browser paints an SVG from a whole pixel and a fractional box was moved up to half a pixel sideways. Rendered at 8x: top and right are 24.00px (16.00px on a phone) on whole-pixel cards, within 0.5px on cards that start on a fraction of a pixel.
- The title and the first line of the lede give way to the mark (48px, a float), where before only the title did. Ledes that take one more line: Asset class mix and Order-book depth at 1440; Volume by session at 1280; Asset class mix, Volume by session and Volume by hour of the week on a phone; at 375 also Off-hours share, shared tickers and the funding Distribution. No title wraps.
- Copy: "Estimated fees, 30 days" is "Fees, 30 days (est.)"; "Median cost, $10k order" and "$100k order" lose "order" on the tiles; the Open interest lede is "One-sided, at UTC day close." so its figures stay level with Daily volume's at 1280. KPI label reserve 28px to 44px, limit 168px. The 260px hide rule is unchanged.

## 2026-12-04 · ui, pictograms engraved with an inner shadow

- The dark groove is gone: dark on a dark card was hard to see at any size. The mark is now a mid grey line (`grey-500`), lighter than the card and under every label, and the cut is drawn inside the line: the upper wall in shadow, the lower wall lit, and a 1px lit lip on the card under it.
- One shared SVG filter, `#engrave`, in the root layout (`feOffset`, `feGaussianBlur`, `feComposite`, `feFlood`), coloured from four tokens in `globals.css`. `CardMark` names it in a `filter` attribute; the `engraved` utility sets the colour and turns the filter off under forced colours and `prefers-contrast: more`.
- Size (36px), line (1.6px, 1.4px on six fine marks) and the equal inset are unchanged. Rendered at 8x with the filter on: top and right are 24.00px (16.00px on a phone) on whole-pixel cards, within 0.5px elsewhere.
- Checked in Chromium only; WebKit and Firefox are not installed on this machine.
- Later the same day: the line went from `grey-500` to `grey-400` and the upper wall from 0.7 to 0.6, because the marks still read too dark. The high-contrast fallback moved to `grey-300` to stay a step above.

## 2026-12-05 · ui, pictograms: a hard shadow, no blur

- The marks read as blurred. The cause was the shading drawn inside the line: two 0.6px walls, each blurred 0.35px, on a line 1.6px thick, with the shade at 0.6 opacity. Nothing of the line was left with a clean edge.
- The `#engrave` filter now draws nothing on the line and blurs nothing. It adds a solid near-black shadow one pixel over the line (`--engrave-shade`, `hsl(210 30% 2%)`, was 0.6 opacity) and a faint light one pixel under it (`--engrave-light`, 0.18 to 0.1). `--engrave-glint` is gone. The line colour (`grey-400`), size, stroke and inset are unchanged.
- Six variants were compared on the live Overview at 1x and 2x (KPI tile, chart card, lead tile, phone). A brighter light under the line (0.18 and up) brought the soft look back, so it stays at 0.1.
- Checks: typecheck, lint and a clean build pass; no overflow or console errors on any page at 1440 and 390; gaps 24.00px (16.00px on a phone) on whole-pixel cards; forced colours and `prefers-contrast: more` still give a plain line. Chromium only. Shots refreshed. Not deployed.

## 2026-12-05 · data, positioning, order flow and the index gap

- Ideas taken from varmonitor.xyz, checked against what QFEX's API serves. New per-market history, read for every market that ever traded (246 of 338): open interest (`/open-interest/{sym}`, `intervalMinutes=1440`), taker buy and sell notional (`/taker-volume/{sym}`) and accounts long and short (`/symbol-long-short/{sym}`, `interval=1d`). A wrong parameter name returns an empty 404.
- Snapshot sections `flows` (daily long and short counts, taker buys and sells, 7-day taker buy share by class, top-10 share of 7-day volume and of open interest, 7-day volume ÷ OI by class) and `premium` (gap between each hour's last trade and QFEX's index, by session, top 40 markets, 28 days). Markets gain `longs`, `shorts`, `net7d`. `milestones` marks the first trade in each class after launch week and the days 50, 100, 150, 200, 250 and 300 markets had traded.
- Checks: per-market OI summed matches the daily series within 0.1%; taker buys plus sells match daily volume over 30 days. Some index prints are 40 to 90% off (SNDK, ANTHROPIC); gaps over 10% are dropped and counted (337 market-hours).
- varmonitor's "price vs reference" was not copied as-is: `/underlier` is QFEX's own index, which keeps moving while the reference market is shut, so the measure is the gap to QFEX's fair value, not drift from the last close.
- Cold builds took past the 70s section deadline at first; fetching only markets that traded and 8 at a time brought it to 44 to 55s. Snapshot cache key `snapshot-v5`.

## 2026-12-05 · ui, market map, positioning and flow, index gap, chart markers

- Overview: Daily volume has a Daily / Cumulative switch (running total since launch, so the line ends at the all-time figure) and lost its mark, since it now has a header control. New Market map card: a squarified treemap, classes then markets, sized by 24-hour volume or open interest; the 50 largest markets get a tile, the rest one tile per class, placed last. In OI mode that tail is 172 markets and $71M, and the map shows it.
- Markets: a "Positioning and order flow" section after the table, with its own range: long share of positions (counts in the tooltip), taker buy share by class, ten-largest-markets share of volume and OI, volume ÷ OI by class. Table columns Long (share of positions, counts on hover) and Net buying, 7d.
- Trading hours: Price vs index, by session. Median, 90th percentile and signed average gap per session; the weekend median is 3.2 bps against 1.8 in the open session, 90th percentile 18.6 against 8.0.
- Dashed markers from `milestones` on Daily volume, Open interest and the four Markets charts. Labels are laid out against the plot's measured width, two rows at most; a label with no room is left off and its line kept.
- `Card` takes `method`, an ⓘ after the title linking to `/method#key`. On 18 cards. Six new Method definitions (positions, takerFlow, concentration, marketMap, indexGap, milestones); Turnover now covers the by-class chart. Class chips and search on the markets table already existed.
- Checks: typecheck, lint and build pass; checked at 1440 and 390 in Chromium, no sideways overflow. Not deployed.

## 2026-12-05 · review fixes

- Method, Limitations: the history and long/short entries said per-market open interest and a long/short breakdown were not available, which the new cards contradict. Reworded: funding history is still current rates only; the long/short split exists only as account counts, never dollars.
- Method, Chart markers: the thresholds are 50 to 300, not 50 to 200.
- Chart markers keyed by position, so two unlabelled markers on one day no longer share a key.
- Market map: a tap shows a tile's tooltip, and a screen-reader list gives every tile's figure and share.
- Not changed: the 10% cut in the index gap. A real 10% move moves QFEX's index with the price in the same hour, so a gap that size between them is a bad print, not a move.

## 2026-12-05 · quieter pictograms

- Card and tile pictograms read too bright. The `engraved` utility now draws the whole mark at `--engrave-opacity` (0.55), so the line and its shadow fade together. Opacity is 1 under `prefers-contrast: more` and forced colours, where the filter is off. DESIGN.md's engraving table updated.
- Checked on Overview in Chromium. lint and typecheck pass.

## 2026-12-05 · domain and GitHub

- qfex.dev (registered at Vercel) is on the project; www.qfex.dev redirects to it with a 308. qfex-monitor.vercel.app still serves.
- Code is on GitHub at rahulmax/qfex-monitor (private). The Vercel project is connected to it, so a push to `main` deploys to production. Before this, deploys were CLI uploads from the working folder.

## 2026-12-05 · no referral link

- Removed the Join QFEX referral button and its disclosure from the sidebar and phone menu, so the site reads as independent analytics and not a funnel. The foot now has a plain "Exchange: qfex.com" link above the credit, styled like it. DESIGN.md updated.
- lint and typecheck pass; foot checked in Chromium at 1440.

## 2026-12-05 · fresh data on deploy, analytics

- `pnpm build` now starts with `build-snapshot.ts --deploy`. On Vercel it builds a live snapshot (budget 180 s, about 47 s in practice) and writes it to `data/snapshot.json` before `next build`, so a new deployment no longer shows the committed file's data for up to an hour. It keeps the committed T-bill yield when FRED refuses Vercel, and on a failed or incomplete build it leaves the committed file and lets the build go on. Off Vercel it does nothing.
- Vercel Web Analytics (`@vercel/analytics`, `<Analytics />` in the root layout). Page views only, no cookies. Hobby plan: 50,000 events a month shared across all projects on the account; collection pauses past that, nothing is billed.
- `data/snapshot.json` refreshed (as of 2026-12-05 06:34 UTC).
- First Vercel run: Hyperliquid rate-limited the trade.xyz volume fetch, so the step kept the committed file as designed. Deploy mode now retries twice (after 30 s and 60 s) before falling back; finished fetches are cached in the process, so a retry asks only for what failed.

## 2026-12-05 · new preview image

- `src/app/opengraph-image.jpg` replaces the PNG. Generated with OpenAI's image model through the Codex CLI, from a brief with the site's colours, logo and two dashboard screenshots as reference: the headline and wordmark on the left, the hour-of-week heatmap, open interest, funding and daily volume cards on the right. No figures in the cards. Resized from 1734 × 907 to 1200 × 630, JPEG quality 88, 174 KB. Checked at 500px wide (Discord's size): headline, wordmark and URL read.

## 2026-12-05 · live market feed

Asked for by the QFEX Discord admin ("integrate market feed").

- `src/lib/live/feed.ts`: one websocket to `wss://mds.qfex.com/` (public, no key) shared by every live component. Hooks subscribe to `market_stats`, `underlier` and `trade` while mounted. Closes while the tab is hidden; reconnects with backoff (1 to 30 s) and when nothing arrives for 20 s. The index stream (about 200 messages a second) and trades are batched, so the page redraws at most once a second and four times a second.
- Markets: price (mark), 24h volume and open interest come live from `market_stats`, about every 5 s; a new Spread column comes from the best bid and offer. OI share is worked out again from the live totals. Feed OI is two-sided contracts, so it is halved and priced at the mark; non-USD markets convert at the snapshot's rate. 24h change, funding, positioning and session stay hourly, and the footnote says so. The short list on Overview stays hourly.
- New page, Live (`/live`, Activity icon): activity since the page opened (trades, volume, share bought at market, largest trade); a trade tape (latest 25, minimum size filter, pause with a count of what came since); mark price vs index for markets whose index currently comes from the reference market, matched to the nearest index reading within 5 s, largest gap first.
- Checked `side` against the order book before labelling it: over 45 s, all 18 trades had buys at the ask and sells at the bid, so it is the side that took liquidity. Method says so.
- Method: a source row for the feed, definitions for the live gap and trade side and size, and a limitation on live figures. DESIGN.md: Pages, Motion.
- Checked in Chromium at 1440 and 390 on a Saturday: 122 markets had an outside index, 115 were on QFEX's own book. The weekend books on some ETFs (TLT, XLF) show spreads over 2,000 bps; they are real and left as they are. lint and typecheck pass.


## 2026-12-05 · funding scale ticks

- The number line on Funding rate vs risk-free rate took its step from the positive side only (top ÷ 4). With the average at −15.6% (commodities near −104%) that gave 16 labels at 1.5% apart, printed over each other. The step now comes from the full width of the line (`niceStep` in `format.ts`: 1, 2, 2.5 or 5 × 10ⁿ, about five intervals), so today's scale is −20% to 5% in 5% steps. Checked at 1440 and 390. lint and typecheck pass.

## 2026-12-05 · compare and map polish

- Venue colours: Lighter amber, Variational rose, Ostium sky (were two close greys and purples on the OI share bar). DESIGN.md updated.
- Compare: the volume-share tile has a sparkline of QFEX's 7-day share over the last 60 days. The "Cheaper on QFEX" tile reads "3 of 10" at $10k and lists the tickers that were cheaper on each venue and those that cost the same; $100k is in the note.
- Controls (buttons, chips, segmented, search, menu) take a faint accent glow on hover (`glow` utility). DESIGN.md Motion.
- Market map: a market is named when its tile would be at least 40 × 40 px (32 × 32 on a phone), instead of the 50 largest. At 1440 that names about 140 markets by open interest, and the grouped US stocks tile drops from $68.9M to $29.4M. The grouped tile takes its own strip at the edge of its class block, so the last named market is no longer squeezed into a sliver (SKHY). When the group is more than half the class, it joins the layout last instead. The map is taller on a phone (32rem) and on wide screens (34rem). Footnote and Method updated.
- Checked at 1440 and 390. lint and typecheck pass.

## 2026-12-05 · this week timeline

- This week: each list is a timeline: a line through the rows, a dot per event (filled grey once past, outlined ahead, accent for the next one). Earnings show 24h volume and open interest as right-aligned columns under a header row, not as repeated labels under the ticker. On a phone the date sits above the name.
- Hover, focus or a tap on a row shows how long until the event (`Countdown` in `components/ui/countdown.tsx`): minutes, hours, days and hours, or weeks and days, from the reader's clock. Events with a date and no time count whole days.
- Checked at 1440 and 390. lint and typecheck pass.

## 2026-12-05 · code review fixes

- Five findings in `docs/reviews/2026-12-05/01-code-review.md`, all valid, all fixed; details in `02-fixes.md`.
- Sections filled from an earlier snapshot are dated (`staleAsOf`), and each page says which of its parts are older than its "as of" time. Compare keeps QFEX's scorecard row on one date.
- The deploy script fills what it could not read from the file it replaces and checks every section before writing.
- Live: activity and the paused-tape count use running totals, not the 5,000-trade list. The watchdog reconnects when market_stats stops, even with other streams busy.
- This week: the countdown is worked out when its tooltip opens and kept current.

## 2026-12-05 · tooltips

- All tooltips are near-black at 95% with a backdrop blur and a hairline edge (`surface-pop`, new `--color-pop`). Hints have a notch (`Tooltip.Arrow`, `fill-pop`). Chart tooltips take the same surface without a notch, since they follow the pointer.
- This week: the countdown points at the row's date (`CountdownRow` and `CountdownAnchor` in `components/ui/countdown.tsx`) instead of the middle of the row. Hover anywhere on the row still opens it after the usual 250 ms, moving to the next row switches at once, and a tap opens and closes it on a phone.
- Checked at 1440 (hover, next row, leave) and 390 with touch (tap, second tap). lint and typecheck pass.

## 2026-12-05 · second code review fixes

- Four findings in `docs/reviews/2026-12-05/03-code-review.md`, all valid, all fixed; details in `04-fixes.md`.
- Daily open interest: non-USD markets are converted day by day from their own history, not with one factor from today's mix (up to 6.4% off before). Factor kept as a fallback, named in diagnostics.
- Compare scorecard: the $10k cost shows "≥" when it is a floor, and no venue is marked ahead on a floor.
- A failed trade.xyz volume history is filled on its own and dated (`xyzVolume`).
- Live feed: a slow handshake gets the full 20 s.
- `data/snapshot.json` regenerated with the new OI series.

## 2026-12-06 · live feed cadence

- Measured `wss://mds.qfex.com/` on 2026-12-06: `market_stats` for all markets (`*`) arrives every 10 s, not 5 s. For a named market it is every 1 s; `mark_price` and `candle` 1 s; `bbo` and `level2` 0.5 s. The QFEX docs say the same for `market_stats`.
- Live footnote, Method (live gap) and the feed comments now say about every 10 seconds. The 20 s watchdog is two missed updates, so it stays.

## 2026-12-06 · Events feed

- Asked for in the QFEX Discord: a feed of what moves the markets. New page, Events (`/events`, Radar icon), and a "Latest events" card at the foot of Overview.
- `src/data/events`: an hourly scan reads `/md/contracts`, `/refdata` and funding schedules, compares each market with the previous scan's readings and records price moves, open interest jumps, funding past ±50% APR, leverage changes, listings and delistings. It adds earnings of listed markets and key releases (the This week filter, now `isKeyEvent` in build.ts) once their time passes, and volume and OI record days from the daily series.
- Moves use the index price, not the last trade: in thin hours one small trade moved IGV's last price 4 to 9% and back every hour. The threshold is the class floor (3% stocks, 2% commodities, 1.5% indices, 0.75% FX) or five times the market's median hourly move over 7 days, whichever is larger, so SOXL and SOXS no longer fire every hour. A move reversed by half or more within two hours is dropped with its reversal. The first backfill gave 307 moves in 7 days; with these rules, 127.
- Storage: a private Vercel Blob store `qfex-monitor-events` (feed and the last readings, two JSON files). Private, because only public stores' reads go through the CDN, and a cached "not found" after a delete made one scan overwrite the feed. The scan now refuses to write when the readings exist but the feed does not.
- Schedule: Vercel Hobby allows one cron run a day, so `.github/workflows/events-scan.yml` calls `/api/events/scan` hourly and `vercel.json` keeps a daily run as a backup. Both send `CRON_SECRET`; the route answers 401 without it. The scan invalidates the `events` cache tag.
- `pnpm events --backfill` filled 2026-11-29 to 12-06 from hourly index history; OI, funding and leverage events start with the scan.
- Method: an Events entry with the rules. CLAUDE.md: `getEvents()` and the scan.

## 2026-12-06 · A live page for each market

- `/live/[ticker]` (also `/live/aapl` for USD markets): QFEX 1-minute candles for the last 6 hours, then live; the mark price, index and mark-vs-index gap; for the 84 markets trade.xyz also lists, its 1-minute close as a line, its mark, and the gap between the venues, with a chart of that gap minute by minute. A side card puts bid, ask, spread, funding, open interest, 24h volume and the age of the last update for both venues side by side. Under it, QFEX's trades in the market since the page opened. A select jumps between markets, pairs first.
- Feeds: QFEX's websocket with named-symbol subscriptions (`market_stats`, `underlier`, `trade`, `candle` with `intervals: ['1MIN']`), so the mark arrives every second rather than every 10; Hyperliquid's (`activeAssetCtx`, `bbo`, `candle` 1m, with a ping every 30 s). `src/lib/live/socket.ts` is a reconnecting socket that pauses while the tab is hidden; `market.ts` holds each venue's stream and publishes to React at most every 250 ms. Charts are TradingView Lightweight Charts (canvas), coloured from the theme tokens; the wheel scrolls the page, drag pans.
- QFEX's REST API sends CORS headers only for qfex.com, so 1-minute history comes through `/api/candles/[ticker]` (snapshot markets only, CDN-cached 30 s). Hyperliquid allows any origin and is read directly.
- The snapshot's share section now keeps every price-checked trade.xyz pair (`share.twins`, ticker and Hyperliquid coin), not only the top 15 by volume. Snapshot cache key bumped to `snapshot-v6`.
- Non-USD markets (Samsung, SK Hynix, Hyundai, CXMT, Kioxia, SoftBank) convert trade.xyz's dollar price at the snapshot's hourly exchange rate; the footnote says so.
- Market names on Markets and Live link to their page; Events already did. A delisted market's name stays plain.
- The event scan now asks QFEX for at most 15 typical moves an hour, two at a time: four backfills in a row got this address blocked by QFEX's CDN (403 on every endpoint) for about half an hour.
- Method: a "QFEX vs trade.xyz, live" definition; both feed sources say what the market pages read.

## 2026-12-06 · Market picker

- The market select on `/live/[ticker]` is now a panel (Radix Popover, `surface-pop`): search, asset-class chips and an "On trade.xyz" toggle (each with counts that follow the other filters), and every market in three columns (two on a phone), grouped by class and busiest first, or in match order while searching. Each result shows its class colour, 24h volume and change from the snapshot, and an `xyz` tag when trade.xyz lists it; the current market is ticked. Keyboard: type to search, ↑ ↓ to move, Enter opens, Esc closes; the input is a combobox pointing at the highlighted option. Results are links, so a modified click opens a new tab.
- `SearchInput` takes `inputProps`; new `no-scrollbar` utility for the chips row, which scrolls sideways on a phone.
- On-off chips (`Chip`: the picker's "On trade.xyz", Markets' big-markets filter) now carry a checkbox: an outlined box when off, an accent box with a tick when on. The background change alone was too slight to read.
- The picker's asset class filter is now the site's segmented control (`Segmented`, which gains an optional count per option), so the chosen class sits on the raised thumb. A class the other filters leave empty is disabled rather than removed, so the tabs never shift.
- `/api/candles/[ticker]` checks the ticker's shape instead of reading the snapshot: while the snapshot was rebuilding, the route waited 30 to 60 s and the chart showed no QFEX candles. QFEX itself refuses symbols it does not list.

## 2026-12-06 · Footer, sidebar foot, glass cards

- A proper footer on every page: brand, what the site is, the disclaimer and the data time; columns for pages, reference (Method, Design system, QFEX) and sources; then the not-advice line, the credit, and icon links to rahulmax.com, X and GitHub (inline SVG marks: Lucide has no brand icons). Pages and Reference sit side by side on a phone.
- The sidebar foot is now one small panel: a live dot, "Hourly snapshot", how long ago, and the exact time (`AsOfPanel`). The disclaimer, exchange link and credit moved to the footer. The phone sheet shows the same panel.
- Cards (`surface-card`, `surface-hero`) are glass: 3% white over the page with a 16 px backdrop blur. `--color-card` is now the colour that gives over the page (`hsl(210 11% 10.6%)`), for the solid fills inside cards.
- Glows toned down: the hover ring (`glow`), the hero's accent shadow and wash, the current-page `halo`, and the page's accent wash.

## 2026-12-06 · Code review

- Wrote a fresh root `review.md` covering the current live-data implementation and event scanner inspection. Two P2 findings remain: empty QFEX book sides retain old quotes, and socket reconnection does not backfill missed candles.
- Both findings reproduced with offline fixtures running the actual stream/socket code. `pnpm typecheck` and `pnpm lint` pass. No application fixes or production changes made.

## 2026-12-07 · Market page: status, book, history, limits

The per-market features from the perps.study comparison (`docs/perps.md`), built into the page's own cards rather than as a copy of their panel.

- **Status row** at the top: the reference market's session with a countdown to the next change and the local time there ("Overnight · Extended hours in 2 h 3 min, 01:56 New York time"); funding running or paused, with the next charge or when it resumes; the highest leverage and margin mode; "Trade on QFEX ↗". Pre-IPO markets read "Around the clock". Countdowns come from QFEX's schedules, not the snapshot, which can be an hour old: until they load the row shows dashes.
- **Price card**: the mark carries its 24-hour change; a 24-hour range bar (hourly candles plus the live mark) with a tick at the mark; the index and trade.xyz figures carry the gaps as notes (`Mark +0.6 bps`, `QFEX +2.6 bps`) instead of two separate stats.
- **Order book card** (new): QFEX's best 8 levels each side from the websocket's `level2` channel, sizes and running totals in US dollars with depth bars, the spread at the mark, a bids-against-asks balance bar, and the price band from `minmax_price` with the room to each edge.
- **History card** (new): tabs for funding (daily APR since listing, the running rate this hour, 30-day and since-listing averages, share of days longs paid), open interest (one side, US dollars, vs 30 days ago, peak), holders (accounts long and short, long share, change over 7 days) and premium (hourly last trade vs index for 30 days, median, share of hours above, median while the reference market is open and while it is shut). A 90 days / All range; it opens on 90 days because the launch weeks swing up to +300% and flatten the rest.
- **Leverage and limits card** (new): highest leverage, largest position at 1× and at the maximum, the tiers as log-scaled bars, then margin, collateral, price and size steps, funding hours, trading since, and the per-account open interest cap. Caps set in the quote currency are converted to dollars.
- **Venues card** loses bid and ask (the book has them) and uses QFEX's live annualised funding (`funding` channel) instead of the snapshot's.
- **Trades**: a "Liq." tag and a liquidations count when `execution_type` is `LIQUIDATION`. Confirmed on the feed: in an hour of every market (36,413 trades) three read `LIQUIDATION` (SOXL twice and ANTHROPIC, all sells, in the same millisecond); the rest read `NEW`.
- Data: `getMarketDetail(ticker)` (`src/data/market-detail.ts`) behind `/api/market/[ticker]` (CDN 5 min, history cached 10 min, refdata, schedules, leverage and holidays 1 hour). Six QFEX requests per market when cold. `fetchLeverage` reads `/leverage`; `RefMarket` gains collateral, steps and the open interest cap. Browser hook `useMarketDetail` refreshes every 15 min.
- Fixed review finding 1 (`review.md`): a BBO entry with an empty side now clears that side instead of keeping the last quote. The ladder's spread uses the ladder's own best prices.
- Testing tripped QFEX's CDN block again (403 on every endpoint): the dev server rebuilt the stale snapshot several times while the page was reloaded. Production is unaffected; locally, keep the snapshot fresh or reload less.

## 2026-12-07 · Market page tape opens with history

- The Trades card on `/live/[ticker]` opens with QFEX's last 100 trades in the market (shows 20) instead of an empty table, then takes live trades on top. New route `/api/trades/[ticker]` (CDN 5 s; pages ask once, on open) reads QFEX's `/trades/{ticker}` (`fetchRecentTrades`; `limit` tops out at 100).
- Live trades win where the two overlap. Trades from the list carry no execution type, so liquidations are marked only on trades that arrive live; the footnote says so.
- No storage needed: QFEX serves the recent trades itself. The Blob store still holds only the events feed.

## 2026-12-07 · Code review refresh

- Replaced root `review.md` for HEAD `be33f4e`: three P2 findings cover liquidation totals lost during bursts, optional trade-history loading blocking candles, and the still-open reconnect backfill gap.
- Offline fixtures reproduced all three and confirmed the earlier empty-BBO fix. Typecheck and lint pass. No application fixes or production changes made.

## 2026-12-07 · Review fixes: liquidation totals, tape loading, reconnect backfill

All three P2 findings in `review.md` (HEAD `be33f4e`) fixed in `src/lib/live/market.ts`:

- Liquidation count and value are kept on the stream, not read back from the published view. Two liquidations inside one 250 ms publish window used to both add to the same old total (count 1, value 300 instead of 2 and 500).
- The recent-trades tape loads on its own (`extras()`), so a slow or stalled `/api/trades` no longer holds up the candle history and the price chart.
- Both streams fetch their candle history again when their socket reopens after the first open (tab shown again, network back), and merge it by minute: fetched candles win for their minutes; older ones and any that arrived live since are kept; the charts redraw. A failed backfill keeps what is drawn. Streams now implement `fetchHistory()` instead of `load()`.
- Checked with an offline fixture driving the real `QfexStream` and `LiveSocket` (fake WebSocket, fetch and visibility): the committed code fails all three cases, the fixed code passes all three. The first liquidation case needs the socket already live: the first message of a connection publishes at once, which hides the bug.

## 2026-12-07 · Count badges on tabs and chips

- The count after a tab's or chip's label (Markets and Live chips, the market picker's class tabs and "On trade.xyz", Events filters) sits in a small pill: `count-badge` in `globals.css`, 6% white with a hairline edge, tabular figures, brighter when its control is selected, dimmer when disabled. Used by `Segmented`, `Chips` and `Chip`, so every control of this kind gets it.

## 2026-12-19 · Snapshot built by GitHub Actions, not in page functions

The Vercel team was paused on 2026-12-18 for going over Hobby's 4 hours of Active CPU in 30 days; this project used 1 h 41 m of it. Observability put almost all of that in page renders: the hourly snapshot rebuild (20-45 s) ran inside whichever render found the cache stale, so `/` averaged 3.5 s of CPU and 20 s wall per render. The API routes were under 2% of it.

- New workflow `.github/workflows/snapshot.yml` runs `pnpm snapshot --upload` at :23 and :53. It builds the snapshot, fills gaps from the newest good one, uploads it to the Blob store as `snapshot/latest.json`, then calls `/api/snapshot/refresh`. A run that finds an upload under 40 minutes old does nothing, so the second slot only matters when GitHub drops the first. `--force` (or the manual run's checkbox) builds anyway. The repo is public, so Actions minutes are free.
- `getSnapshot()` reads the uploaded snapshot (cached 10 minutes, tag `snapshot`). If it is missing or over 90 minutes old, the site builds its own as before, so figures are never older than they were.
- `/api/snapshot/refresh` (`CRON_SECRET`) drops the tag and revalidates every page, including the ones prerendered at deploy from the committed file.
- Blob helpers moved to `src/data/blob.ts`; the events store and `src/data/snapshot-store.ts` both use them.
- QFEX's public leaderboard no longer sends `start_equity` or `end_equity` (only `pnl` and `return_percent`). They were read as `NaN`, which the page showed as a dash and which failed the snapshot schema, so no snapshot could be written. Equity is now `null` when QFEX leaves it out; `totalEquity` is `null` unless every row has one. The page looks the same.
- Checked: a local build and upload (all sections ok, 365 KB), a read back from the store, and `next start` locally: after a refresh, `/` re-rendered in 0.7 s with the uploaded `asOf`.
- Needs the GitHub secret `BLOB_READ_WRITE_TOKEN` (same value as Vercel's). `CRON_SECRET` is already set.
