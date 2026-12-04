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

/**
 * FRED refuses some cloud hosts, so a live build on Vercel can come back without the T-bill
 * yield. It moves slowly; keep the last value from the committed file rather than drop it.
 */
const keepTbill = (snap: Snapshot): Snapshot =>
  snap.funding && snap.funding.tbill === null && committed.funding?.tbill != null
    ? { ...snap, funding: { ...snap.funding, tbill: committed.funding.tbill } }
    : snap

/**
 * A section a live build could not produce (a Hyperliquid 429, a slow endpoint, a venue that was down)
 * is filled from the committed snapshot and named in `staleSections`, so the page shows older numbers
 * rather than none, and a share is never published with a venue counted as zero.
 */
const fillFromCommitted = (snap: Snapshot): Snapshot => {
  const next: Snapshot = { ...snap }
  const stale: string[] = []
  const fill = (name: string, needed: boolean, apply: () => void) => {
    if (needed) {
      apply()
      stale.push(name)
    }
  }
  fill('share', (!snap.share || snap.share.xyzMarkets == null || snap.share.headlineQfexShare == null) && !!committed.share, () => {
    next.share = committed.share
  })
  fill('hours', !snap.hours && !!committed.hours, () => {
    next.hours = committed.hours
  })
  if (next.hours && !next.hours.vsXyz && committed.hours?.vsXyz) {
    next.hours = { ...next.hours, vsXyz: committed.hours.vsXyz }
    if (!stale.includes('hours')) stale.push('hours')
  }
  fill('weekend', !snap.weekend && !!committed.weekend, () => {
    next.weekend = committed.weekend
  })
  fill('execution', !snap.execution && !!committed.execution, () => {
    next.execution = committed.execution
  })
  fill('traders', !snap.traders && !!committed.traders, () => {
    next.traders = committed.traders
  })
  fill('calendar', !snap.calendar && !!committed.calendar, () => {
    next.calendar = committed.calendar
    next.calendarMeta = committed.calendarMeta
  })
  fill('funding', !snap.funding && !!committed.funding, () => {
    next.funding = committed.funding
    const old = new Map(committed.markets.map((m) => [m.ticker, m]))
    next.markets = snap.markets.map((m) => {
      const o = old.get(m.ticker)
      return o ? { ...m, fundingApr: o.fundingApr, fundingPaused: o.fundingPaused, fundingHoursPerWeek: o.fundingHoursPerWeek } : m
    })
  })
  fill('flows', !snap.flows && !!committed.flows, () => {
    next.flows = committed.flows
    const old = new Map(committed.markets.map((m) => [m.ticker, m]))
    next.markets = next.markets.map((m) => {
      const o = old.get(m.ticker)
      return o ? { ...m, longs: o.longs ?? null, shorts: o.shorts ?? null, net7d: o.net7d ?? null } : m
    })
  })
  fill('premium', !snap.premium && !!committed.premium, () => {
    next.premium = committed.premium
  })
  next.staleSections = stale
  return next
}

const cached = unstable_cache(
  async () => fillFromCommitted(keepTbill(await buildSnapshot({ budgetMs: BUILD_BUDGET_MS }))),
  ['snapshot-v5'],
  { revalidate: 3600 },
)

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
