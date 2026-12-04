# Data fixes round 2 (2026-12-04)

1. trade.xyz volume: 19 of 128 candle requests failed before; now 0 failed (retries with backoff, concurrency 3). 7d QFEX share 12.1% -> 10.0%, 30d 10.1% -> 9.1%, prior 30d 11.6% -> 10.9%. Series is null if any market fails. markets 104 -> 128. Caveat: Hyperliquid rate-limits bursts, so build time is 55.6 s on a fresh limit and much longer if another build ran in the last minute.
2. Lighter: both instances, non-crypto, 16 symbols added. $119.3M -> $231.1M (mainnet + Robinhood). QFEX rank 2 -> 3 of 5 (trade.xyz $4.14B, Lighter $231M, QFEX $182M, Variational $165M, Ostium $3.6M). Headline QFEX share 3.95% -> 3.86%. History latest still 4.13% (QFEX/trade.xyz/Ostium, 12-03).
3. 10x correction: cumulative volume $35.600B -> $35.700B; local-currency excess removed $2.18B -> $2.08B. Disclosure moved to the Volume entry.
4. Calendar: filter by name; economic rows 14 -> 10 (NFP, FOMC, US CPI, SELIC, BoC, SNB, Riksbank, BoE, ECB, BoJ). Foreign CPI dropped. No US PCE in the 14-day window.
5. Weekend: leave-one-out slope 0.59 to 1.89 (all 1.65); residual correlation 0.27 (leave-one-out -0.16 to 0.38). In Method, stated plainly as unsettled.
6. Zero bucket uses the unrounded rate: zero count 108 -> 98 (buckets now 11/9/75/98/35/7/0/2, OI-weighted APR -3.56%).
7. Depth: aggregated-book failures now retry and drop the read, not flag. Flags now: US500 QFEX depth, PLTR xyz $100k cost. Method says grouped books are approximate.
8. Sessions paragraph matches the 5-minute split.
9. vol7dChange null under $250K prior-week volume: 89 markets null; none above +1,000% remain.
10. Variational note added to the share entry ($199M long side would outrank QFEX).

Checks: pnpm snapshot ok, tsc and lint clean. No next build.
