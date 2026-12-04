import 'server-only'
import { unstable_cache } from 'next/cache'
import { buildSnapshot } from './build'
import fallback from '../../data/snapshot.json'
import type { Snapshot } from './types'

const cached = unstable_cache(buildSnapshot, ['snapshot-v1'], { revalidate: 3600 })

/** The one entry point for the UI. Live data, cached an hour; the committed snapshot if a build fails. */
export const getSnapshot = async (): Promise<Snapshot> => {
  // Every build worker would otherwise fetch live data and blow the build time limit.
  if (process.env.NEXT_PHASE === 'phase-production-build') return fallback as unknown as Snapshot
  try {
    return await cached()
  } catch (err) {
    console.warn('[snapshot] live build failed, serving data/snapshot.json:', (err as Error).message)
    return fallback as unknown as Snapshot
  }
}
