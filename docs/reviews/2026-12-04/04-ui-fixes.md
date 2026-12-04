# QFEX Monitor: UI fix round 2 report

All 12 items are done, checked on a production build, and committed to main. Not deployed.

typecheck, lint and build pass on the tip (64d43b1). No horizontal overflow at 390, 768, 1024, 1280, 1440 or 1728 on Overview, Around the clock, Compare and Markets; none at 390 or 1440 on Leaderboard and Method. No console errors. Layout shift is 0.0001 or less on all six pages at 1440 and 390.

## Items

1. Compare scorecard: done. First thing on the page, "QFEX next to trade.xyz". Eight lines: 30d OI growth, 30d volume growth, 30d volume, OI, median spread, median $10k cost, off-hours share on shared tickers, listed markets. The venue ahead sits in a raised cell (grey-700, semibold, "Ahead" for screen readers). No sentences, no green or red. QFEX leads on OI growth (+25.1% vs +2.3%) and listed markets (237 vs 128); trade.xyz leads the other six. The card is hidden when trade.xyz has no values. It has a skeleton.
2. Around the clock hero: done. QFEX 17.6% and trade.xyz 36.3% on shared tickers lead, as two figures on one 0 to 100% scale. The 24.0% all-markets figure and off-hours volume sit under them with a small gauge. The trend card beside it defaults to shared tickers with both lines.
3. OI tiles: done on Overview and Compare. Under the delta: "Change in day-end close: $190M on 3 Dec." The hint gives both closes.
4. Fees tile: done. "$1.24M+", high estimate and basis in the hint, delta +20.4% from growth.feesLow.mom.
5. Weekend and footnotes: done. Slope reads 1.65 with "0.59 to 1.89" under it. Weekend card and heatmap footnotes are one line each; the sample-size caveat stays. Compare footnotes are one line each. Fee rates, classification and the spread definition (with its formula) moved to Method.
6. Markets: done. Top 50 of the current sort by default, "Show all 237" under the table, "Show top 50" to fold back. An "OI over $1M" chip (35 markets). A search is never cut short. The cut comes after the sort.
7. Hollow cards: done. Off-hours hero (trend chart fills its card), funding Distribution (bars fill), "Volume: QFEX and trade.xyz" (chart fills). The hour-of-week heatmap went hollow once its footnote shrank, so its rows now share the card height on wide screens.
8. Focus ring: done. One accent ring from the first frame on nav, controls and sort headers. The cause was transition-colors also animating outline-color; the outline colour is now set on every element. Markets chips measure 44px effective on a phone, including the wrapped row.
9. Footer: top rule removed, 64px of space instead.
10. Anchor scroll: done. /calendar lands on #this-week about 200ms after load, /execution about 116ms. An inline script in the root layout waits for the streamed content and scrolls.
11. Loader proof: done, see below. The idle progress bar is visibility: hidden, opacity 0, scaleX 0.
12. Zero funding bucket: no UI change needed. The data now compares unrounded rates (98 markets); the histogram shows it as the grey bar with a "0%" tick.

One extra fix found in the final sweep: the Leaderboard header shifted by 0.0097 at 1440 when Inter arrived, because the window and the profitable-only note ran together and wrapped at a moving point. They are two lines now, and the placeholder header matches. Shift is 0.

## Loader proof

Screenshots, production build:

- /private/tmp/claude-501/s/292911325060/scratchpad/q/f2/loader-progress.png
- /private/tmp/claude-501/s/292911325060/scratchpad/q/f2/loader-progress-crop.png
- /private/tmp/claude-501/s/292911325060/scratchpad/q/f2/loader-skeleton-markets.png
- /private/tmp/claude-501/s/292911325060/scratchpad/q/f2/loader-skeleton-hours.png
- /private/tmp/claude-501/s/292911325060/scratchpad/q/f2/loader-skeleton-compare.png

Progress bar: every route (_rsc) request held 2.5 s. The bar is "loading" and visible at +400ms after the click, "done" when the page arrives, "idle" 700ms later.

Skeleton: full page load at 150 kbit/s with CSS and JS already cached. On screen 867 to 1582ms on /markets, 782 to 884ms on /hours, 780 to 984ms on /compare.

Two things the reviewer should know:
- A skeleton never shows on client navigation. The old page stays and the bar covers the wait. That is by design.
- Blocking prefetch requests outright is not a valid test: Next falls back to a full page load and the bar never gets a chance. Hold the requests instead.

Scripts: /private/tmp/claude-501/s/292911325060/scratchpad/q/loader.mjs and the others in that folder.

## Commits (oldest first)

- d2041fd Format the files this round touches with the repo's prettier config (formatting only)
- cdc7200 One accent focus ring, 44px chip rows, no footer rule, anchors scroll on load
- 9281227 Overview tiles: say what the open interest change compares; fees show the low estimate
- aa753ac Compare: QFEX next to trade.xyz scorecard leads the page; footnotes cut to one line
- c7f9faa Around the clock: the same-ticker comparison is the hero; weekend slope shows its range
- 9d3df73 Markets: top 50 by default with Show all, an OI over $1M filter; Distribution fills its card
- 693293a Leaderboard header: window and profitable-only note on lines of their own
- 64d43b1 Docs and shots for fix round 2

Every commit typechecks on its own.

## Things to know

- Formatting commit: the files I touched were not formatted to the repo's .prettierrc, so my first prettier run produced a 1300-line diff. I split that out as d2041fd so the feature commits read cleanly. copy.ts, globals.css, heatmap.tsx and the three leaderboard files are still unformatted; I left them alone.
- History rewrite of my own commits: two intermediate commits had copy.ts lines misplaced by partial staging and failed typecheck. I soft-reset to 9281227 and recommitted the last three chunks. The final tree was identical. No data-agent commits were on top at the time. The old commits are only in the reflog.
- The data agent never messaged me, but its commits delivered everything I needed (feesLow, xyzMarkets, leave-one-out slope, null 7d change, the Zero bucket, Lighter as both instances).

## Open notes

- The venue label still reads "Lighter (non-crypto markets)" in copy. Method explains both instances. Say if you want the label changed.
- The hero's two secondary stats on Around the clock stack in two rows at 1440. It reads fine; it is not one row.
- Skeleton heights are close to the pages, not exact. Shift on a slow load was not re-measured for the new scorecard and hero skeletons.
- Loader timings come from one run each on a local production build.

## Docs

- docs/DESIGN.md: scorecard, like-for-like hero, delta basis, low-estimate figure, one-line footnotes, card fill rules, table row cap and the on-off chip, focus ring cause, anchor script, footer, loader facts.
- docs/PROGRESS.md: entry "2026-12-04 · ui, fix round 2 (verification)".
- docs/shots: all six pages at 1440 and 390, refreshed.
