# Fixes for the second 2026-12-05 code review

All four findings checked against the code and found valid. Each is fixed as below. lint and typecheck pass; Compare, Overview and Live render in dev with no errors.

## 1. Historical open interest scaled by today's currency mix

- The exchange's OI series adds non-USD markets in their own currency. It was converted with one factor from today's mix, applied to every day since the first non-USD market traded.
- Now each non-USD market's own OI history (contracts at that day's close, the same pricing the positioning section uses) gives what it added on each day, and only that part is converted to US dollars. The rest of the series stays as the exchange reports it. The 11 histories are read before the series is built and cached, so flows reuses them.
- If any of those histories fails, the build falls back to the old factor. `diagnostics.oiSeries.method` says which was used, with the factor's gap from the per-market figure on the last day and at its worst.
- Live build, 5 Dec: the two agree within 1.15% on the last day. The worst gap was 6.4% (26 Nov). The positioning cross-check (per-market OI against the series) moved from −2.6% to −1.5%. Open interest 7 days ago went from $150.2M to $144.8M.

## 2. Scorecard treated a floor cost as exact

- The $10k cost line on the Compare scorecard now uses `medianCost`, as the Execution section does. A median that is a floor shows "≥".
- The chip that marks the venue ahead is left off when the lower figure is a floor, since its real cost could be the higher one.
- The "Cheaper on QFEX" tile was already safe: it leaves out tickers where either venue's cost is a floor.

## 3. Missing trade.xyz volume history skipped the fallback

- `fillFrom` fills `share.xyzVolume` on its own when current share is fine but the candle history failed. It is marked stale as `xyzVolume`, dated from the base, or from the base's own share date if that was filled too. Compare names it in its header ("trade.xyz volume history is from …").
- The deploy script's check already required `share.xyzVolume`; it now finds it filled instead of refusing the whole file.
- This happened on the first snapshot run after the fix: the history failed, was filled and dated, and the file was written. A second run a minute later was complete, and that is the committed file.

## 4. Watchdog closed slow handshakes after 5 seconds

- `open()` now starts both clocks (last message, last market_stats) when it creates the socket. A handshake gets the full 20 s, a previous connection's last message no longer counts against a new one, and a socket that never opens is still closed and retried after 20 s.
