# QFEX Monitor: plan

Independent analytics for QFEX, the 24/7 perpetuals exchange for stocks, indices, commodities and currencies. Modelled on varmonitor.xyz (independent Variational analytics). Not affiliated with QFEX; the footer says so.

## Goal

A multi-page dashboard the QFEX team would want to share. It leads with what only QFEX can show (trading while the reference market is closed) and uses the metrics Taiki Maeda watches for perp DEXes: open interest, non-crypto share of perp OI, volume/OI turnover, funding as carry, cross-venue trading cost.

## Pages

| Route | Page | Main content |
|---|---|---|
| `/` | Overview | KPI tiles with range deltas, daily volume and OI, class mix, top markets |
| `/markets` | Markets | Every market: price, 24h change, volume, OI, funding, leverage, session, 30-day sparkline |
| `/share` | Market share | OI history vs trade[XYZ], Ostium, Lighter Robinhood perps; non-crypto OI now incl. Variational; same-ticker QFEX vs trade.xyz |
| `/hours` | Around the clock | Volume by session, hour-of-week heatmap, share traded while the reference market is closed, weekend move vs Monday open |
| `/execution` | Execution | Spread, depth and cost to trade $10k/$100k, QFEX vs trade.xyz on the same tickers |
| `/funding` | Funding | Funding by market, distribution, OI-weighted average vs T-bill |
| `/traders` | Traders | Public leaderboard: PnL, return, equity |
| `/calendar` | Calendar | Upcoming earnings for listed markets and economic releases |
| `/method` | Method | Sources, definitions, how each estimate is made |

## Stack

Next.js 15 App Router, React 19, TypeScript, Tailwind v4, Tremor chart components (copy-paste Tremor Raw on recharts 2), Inter only, Lucide icons. pnpm.

Data: server-side fetch of public, keyless APIs (QFEX, DefiLlama, Hyperliquid, Variational, FRED), cached with ISR (1 hour). `pnpm snapshot` writes `data/snapshot.json`, which is also the fallback when a live source fails. Contract: `src/data/types.ts`.

## Design

Dark only. References: NEBO.Bank soft charcoal cards (layered greys, soft top highlight, deep soft shadows, large radii, one warm accent) and a navy data wall (thin gridlines, small unit labels, gauges, capped bars, tabular numbers). Accent: teal-green, brighter than QFEX's brand. One typeface: Inter, with tabular figures for data. Tremor charts restyled to the system. Animation per Emil Kowalski's rules (ease-out custom curves, under 300 ms for UI, staggered entrances, reduced-motion respected). Spacing and type per Refactoring UI (fixed scales, hierarchy by weight and colour, not size alone).

## Copy

MDN/MSDN reference style plus Basecamp microcopy: plain, specific, short. No hype. All visible strings live in `src/content/` so the copy pass can edit them in one place.

## Phases and owners

1. Scaffold, data contract, plan (orchestrator).
2. In parallel: data layer and snapshot (data agent, Sonnet) · design system, UI kit and pages (UI agent, Fable).
3. Integrate on live data, build, screenshot review (orchestrator).
4. Polish pass: Refactoring UI audit and Emil animation review (Fable).
5. Copy pass (Antigravity, Gemini 4 Argon), then review.
6. Deploy to Vercel. Log in `docs/PROGRESS.md`.
