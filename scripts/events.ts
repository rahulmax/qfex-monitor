// The script runs outside Next, so section caches live in memory for this process.
process.env.SNAPSHOT_NO_NEXT_CACHE = '1'

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { runBackfill, runScan } from '../src/data/events/scan'
import type { Snapshot } from '../src/data/types'

/**
 * `pnpm events`: one scan, the same one the hourly job runs on the site.
 * `pnpm events --backfill`: first fill the last 7 days from hourly candles and the calendar, then scan,
 * so the next scan has readings to compare with. Run once when the feed is new or was emptied.
 * Needs BLOB_READ_WRITE_TOKEN; `vercel env pull .env.local` writes it.
 */
const main = async () => {
  if (!process.env.BLOB_READ_WRITE_TOKEN) throw new Error('BLOB_READ_WRITE_TOKEN is not set. Run `vercel env pull .env.local`.')
  if (process.argv.includes('--backfill')) {
    const snap = JSON.parse(readFileSync(resolve(__dirname, '../data/snapshot.json'), 'utf8')) as Snapshot
    const firstTraded = new Map(snap.markets.filter((m) => m.firstTraded).map((m) => [m.ticker, m.firstTraded as string]))
    const { typical, ...result } = await runBackfill(firstTraded)
    console.log('[events] backfill:', result)
    // The backfill's typical moves save the scan from working them out again, 40 at a time.
    console.log('[events] scan:', await runScan(Date.now(), typical))
    return
  }
  console.log('[events] scan:', await runScan())
}

main().catch((err) => {
  console.error('[events] failed:', err)
  process.exit(1)
})
