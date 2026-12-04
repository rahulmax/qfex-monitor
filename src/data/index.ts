import 'server-only'
import { unstable_cache } from 'next/cache'
import { buildSnapshot } from './build'
import fallback from '../../data/snapshot.json'
import type { Snapshot } from './types'

const committed = fallback as unknown as Snapshot

/** A live build takes 20-45 s; the page function allows 120 s (maxDuration in the root layout). */
const BUILD_BUDGET_MS = 100_000
/** After a failed live build, serve the committed file for this long before trying again. */
const RETRY_AFTER_MS = 5 * 60_000

const withBudget = <T>(work: Promise<T>): Promise<T> =>
  Promise.race([
    work,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error('live build over budget')), BUILD_BUDGET_MS)),
  ])

/**
 * FRED refuses some cloud hosts, so a live build on Vercel can come back without the T-bill
 * yield. It moves slowly; keep the last value from the committed file rather than drop it.
 */
const keepTbill = (snap: Snapshot): Snapshot =>
  snap.funding && snap.funding.tbill === null && committed.funding?.tbill != null
    ? { ...snap, funding: { ...snap.funding, tbill: committed.funding.tbill } }
    : snap

/**
 * Hyperliquid rate-limits bursts. When a live build comes back without trade.xyz data, a share
 * without the biggest venue would read far too high, so keep the committed sections instead.
 */
const keepXyz = (snap: Snapshot): Snapshot => {
  const next = { ...snap }
  if (snap.share?.xyzMarkets == null) next.share = committed.share
  if (snap.hours && !snap.hours.vsXyz && committed.hours?.vsXyz) next.hours = { ...snap.hours, vsXyz: committed.hours.vsXyz }
  if (!snap.execution) next.execution = committed.execution
  return next
}

const cached = unstable_cache(async () => keepXyz(keepTbill(await withBudget(buildSnapshot()))), ['snapshot-v3'], {
  revalidate: 3600,
})

let failedAt = 0
let inFlight: Promise<Snapshot> | null = null

const load = async (): Promise<Snapshot> => {
  try {
    return await cached()
  } catch (err) {
    failedAt = Date.now()
    console.warn('[snapshot] live build failed, serving data/snapshot.json:', (err as Error).message)
    return committed
  }
}

/** The one entry point for the UI. Live data, cached an hour; the committed snapshot if a build fails. */
export const getSnapshot = async (): Promise<Snapshot> => {
  // Every build worker would otherwise fetch live data and blow the build time limit.
  if (process.env.NEXT_PHASE === 'phase-production-build') return committed
  if (Date.now() - failedAt < RETRY_AFTER_MS) return committed
  // Concurrent callers (layout and page) share one attempt.
  inFlight ??= load().finally(() => {
    inFlight = null
  })
  return inFlight
}
