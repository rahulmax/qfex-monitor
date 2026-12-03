# Progress log

Newest last. Each entry: date, who, what changed, what's open.

## 2026-12-04 · orchestrator

- Scaffolded the repo (Next 15.5, React 19, Tailwind 4, recharts 2 with the `react-is` override).
- Wrote the data contract `src/data/types.ts` and `docs/PLAN.md`.
- Verified keyless QFEX endpoints: `/md/contracts`, `/refdata` (incl. `market_hours` per market), `/defillama/metrics`, `/candles/{ticker}?resolution=1HOUR|1DAY`, `/public/leaderboard`. Per-symbol history endpoints (`/open-interest`, `/funding`, `/taker-volume`, `/underlier`, `/symbol-long-short`) return empty 404s, so they are not used.
- Long OI always equals short OI in `/md/contracts`, so there is no long/short split to show.
- DefiLlama OI slugs: `qfex`, `trade[xyz]`, `ostium`, `lighter-robinhood-perps`, `variational`.
- Next: data agent and UI agent start in parallel.
