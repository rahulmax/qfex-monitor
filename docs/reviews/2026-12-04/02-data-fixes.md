# Data fixes report (2026-12-04)

Commit 8f3d581 (code, schema, method text, snapshot) and the PROGRESS entry. Full list with field names: `docs/PROGRESS.md`, entry "data, accuracy fixes and new data".

## Before -> after
- Funding APR: scaled over funding hours (120 h/week for US stocks). OI-weighted average -1.23% -> -4.08% (includes a fresher snapshot). Paused: 2 markets, both have a last-running rate.
- Cumulative volume: $35.636B -> $35.600B (5 days where the local-currency excess was not removed).
- OI: 7d ago 151.4M -> 153.1M, 30d ago 172.2M -> 151.6M (series to series; series latest 189.6M on 2026-12-03 vs live 182.1M). OI 7d +23.9%, 30d +25.1%.
- Weekend vs Monday: 12 weekends, 25 markets, 284 points; hit rate 58.0% -> 55.9%, correlation 0.61 -> 0.58, slope 1.65. Leave-one-weekend-out: hit rate 50.9% to 60.2%, correlation 0.23 to 0.66. OPENAI and ANTHROPIC excluded.
- Share: QFEX headline 3.95% (live, 5 venues) vs history latest 4.13% (2026-12-03, QFEX/trade.xyz/Ostium). Ostium 7.2M -> 3.6M. Lighter 150M (DefiLlama slug, mixed) -> 119M non-crypto from Lighter's API ($239M crypto excluded).
- Off-hours share (QFEX top 40): 24.1% -> 24.0%; on shared tickers QFEX 17.6% vs trade.xyz 36.3%.
- Execution: fee basis now tier 5 on QFEX (10/5 bps) and 0.9 bps on trade.xyz. PLTR xyz no longer a lower bound; QFEX US500 and US100 books stop short of 10 bps and are flagged.
- Calendar: 39 -> 14 economic rows. Feed stale since 2026-11-29.
- Class mix: 30d volume 57.5/0.0/23.8/18.7/0.0 (us/world/index/commodity/fx), sums to 100.0.
- New: QFEX share of QFEX+trade.xyz volume 12.1% (7d), 10.1% (30d), 11.6% (prior 30d). Growth 30d: volume +28.1%, OI +25.1%, fees +21.4%. Top-10 OI share 28.1%; 203 of 237 markets under $1M OI.

## Not fixed
- Early-close days: QFEX calendar has no early-close data.
- QFEX book depth: the API has no depth parameter, so thin QFEX books stay lower bounds.
- Lighter and Variational history: no daily split by asset type.
- Skipped as agreed: hourly spread/depth series, trader counts, liquidations, per-market OI history.
- trade.xyz dollar volume is base volume x candle close, an approximation.
- Lighter and Variational classification is by symbol and name, so the non-crypto totals are approximate.

## Checks
`pnpm snapshot` ok (31 s, 263 KB), `tsc --noEmit` clean, `pnpm lint` clean. No `next build`.
