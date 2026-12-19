import 'server-only'
import { unstable_cache } from 'next/cache'
import { buildSnapshot, fillFrom } from './build'
import fallback from '../../data/snapshot.json'
import { hasStore, readFeed } from './events/store'
import { buildMarketDetail } from './market-detail'
import { ageMinutes, readStoredSnapshot } from './snapshot-store'
import type { EventFeed, MarketDetail, Snapshot } from './types'

const committed = fallback as unknown as Snapshot

/** A live build takes 20-45 s; the page function allows 120 s (maxDuration in the root layout). */
const BUILD_BUDGET_MS = 100_000
/** After a failed live build, serve the committed file for this long before trying again. */
const RETRY_AFTER_MS = 5 * 60_000

/**
 * FRED refuses some cloud hosts, so a live build on Vercel can come back without the T-bill
 * yield. It moves slowly; keep the last value from the committed file rather than drop it.
 */
const keepTbill = (snap: Snapshot): Snapshot =>
  snap.funding && snap.funding.tbill === null && committed.funding?.tbill != null
    ? { ...snap, funding: { ...snap.funding, tbill: committed.funding.tbill } }
    : snap

const cached = unstable_cache(
  async () => fillFrom(keepTbill(await buildSnapshot({ budgetMs: BUILD_BUDGET_MS })), committed),
  ['snapshot-v6'],
  { revalidate: 3600 },
)

/** The cache tag `/api/snapshot/refresh` invalidates after the workflow uploads a new snapshot. */
export const SNAPSHOT_TAG = 'snapshot'

/**
 * The workflow uploads a snapshot every hour. Past this age it has missed a run, and the site builds
 * its own as it did before the workflow, so the figures are never older than they were then.
 */
const STORED_MAX_AGE_MIN = 90

const cachedStored = unstable_cache(async () => readStoredSnapshot(), ['snapshot-stored-v1'], {
  revalidate: 600,
  tags: [SNAPSHOT_TAG],
})

/** The uploaded snapshot, or null when there is no store, no file, or the file is too old. */
const stored = async (): Promise<Snapshot | null> => {
  if (!hasStore()) return null
  try {
    let snap = await cachedStored()
    // The cache can be up to ten minutes behind the store: ask the store before building live.
    if (!snap || ageMinutes(snap) >= STORED_MAX_AGE_MIN) snap = await readStoredSnapshot()
    if (!snap) return null
    if (ageMinutes(snap) < STORED_MAX_AGE_MIN) return snap
    console.warn(`[snapshot] uploaded snapshot is ${Math.round(ageMinutes(snap))} min old, building live`)
    return null
  } catch (err) {
    console.warn('[snapshot] uploaded snapshot unreadable, building live:', (err as Error).message)
    return null
  }
}

let failedAt = 0
let inFlight: Promise<Snapshot> | null = null

const load = async (): Promise<Snapshot> => {
  const uploaded = await stored()
  if (uploaded) return uploaded
  if (Date.now() - failedAt < RETRY_AFTER_MS) return committed
  try {
    return await cached()
  } catch (err) {
    failedAt = Date.now()
    console.warn('[snapshot] live build failed, serving data/snapshot.json:', (err as Error).message)
    return committed
  }
}

/**
 * The one entry point for the UI. The snapshot GitHub Actions uploads each hour; a live build, cached
 * an hour, when that one is missing or stale; the committed snapshot if a live build fails.
 */
export const getSnapshot = async (): Promise<Snapshot> => {
  // Every build worker would otherwise fetch live data and blow the build time limit.
  if (process.env.NEXT_PHASE === 'phase-production-build') return committed
  // Concurrent callers (layout and page) share one attempt.
  inFlight ??= load().finally(() => {
    inFlight = null
  })
  return inFlight
}

/** The cache tag the hourly scan invalidates after it writes the feed. */
export const EVENTS_TAG = 'events'

const cachedEvents = unstable_cache(async () => readFeed(), ['events-v1'], { revalidate: 600, tags: [EVENTS_TAG] })

/**
 * The second entry point: the event feed, newest first. Null when the feed cannot be read (no store
 * token, as in a fresh local checkout, or the store is down); the page says so instead of showing none.
 */
export const getEvents = async (): Promise<EventFeed | null> => {
  if (!hasStore()) return null
  try {
    return await cachedEvents()
  } catch (err) {
    console.warn('[events] feed read failed:', (err as Error).message)
    return null
  }
}

const detailInFlight = new Map<string, Promise<MarketDetail>>()

/**
 * One market's history, caps and calendar, for its page. Built on request from QFEX's API (its
 * slow parts are cached ten minutes), not from the snapshot, so it never waits on a snapshot
 * rebuild. Throws when QFEX does not list the market.
 */
export const getMarketDetail = (ticker: string): Promise<MarketDetail> => {
  let p = detailInFlight.get(ticker)
  if (!p) {
    p = buildMarketDetail(ticker).finally(() => detailInFlight.delete(ticker))
    detailInFlight.set(ticker, p)
  }
  return p
}
