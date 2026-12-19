# QFEX Monitor

Independent analytics site for QFEX (24/7 perps on stocks, indices, commodities, FX). Not affiliated with QFEX. Plan: `docs/PLAN.md`. Log: `docs/PROGRESS.md` (append an entry after each meaningful chunk).

- pnpm only. Dev server: `pnpm dev` (port 4030). Lint: `pnpm lint`. Types: `pnpm typecheck`.
- Data contract: `src/data/types.ts`. UI reads only `getSnapshot()`, `getEvents()` and `getMarketDetail()` from `@/data`. Market pages (`/live/[ticker]`) read QFEX and Hyperliquid in the browser; QFEX history comes through `/api/candles/[ticker]` (1-minute candles), `/api/trades/[ticker]` (last 100 trades) and `/api/market/[ticker]` (funding, open interest, holders and premium history, leverage caps, session and funding schedules), because QFEX’s REST API allows browser requests only from qfex.com.
- Snapshot: GitHub Actions builds it twice an hour (`.github/workflows/snapshot.yml`, `pnpm snapshot --upload`) into the Blob store and calls `/api/snapshot/refresh`. `getSnapshot()` reads that; if it is over 90 minutes old the site builds its own. Needs the GitHub secret `BLOB_READ_WRITE_TOKEN`.
- Events: an hourly scan (`src/data/events`, route `/api/events/scan`) writes the feed to a private Vercel Blob store. GitHub Actions calls it hourly, Vercel cron daily as a backup; both send `CRON_SECRET`. `pnpm events` runs one scan locally, `pnpm events --backfill` refills the last week (needs `vercel env pull .env.local`).
- Ownership: data layer owns `src/data/**`, `scripts/**`, `data/**`. UI owns `src/app/**`, `src/components/**`, `src/content/**`, `src/lib/**`, `src/styles/**`.
- All visible copy lives in `src/content/`. Style: MDN/MSDN reference + Basecamp microcopy. Plain, specific, short. No hype.
- Named exports only (except pages/layouts). 2-space indent, single quotes, no semicolons. Lucide icons. Inter is the only typeface.
- Dark theme only. Accent is teal-green. Green/red are reserved for up/down deltas only where they can't be confused with the accent.
- Branching: commit straight to `main`. Remote: `origin`, github.com/rahulmax/qfex-monitor (public, personal account `rahulmax`; the repo pins that git user). Vercel project `rmax/qfex-monitor` is connected to it: a push to `main` deploys to production at https://qfex.dev (www and qfex-monitor.vercel.app point there too).
- Reviews: accuracy, value and UX review reports and the fix reports that answered them live in `docs/reviews/<date>/`, each with a README index. Read the latest before changing figures or page structure.
