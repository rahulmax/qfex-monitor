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
