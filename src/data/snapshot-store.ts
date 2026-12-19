import { readJson, writeJson } from './blob'
import type { Snapshot } from './types'

/**
 * The snapshot GitHub Actions builds every hour (`pnpm snapshot --upload`, `.github/workflows/snapshot.yml`).
 * The site reads it from the Blob store instead of building it in a page function, which takes 20-45 s
 * of a function's time each hour.
 */
const SNAPSHOT = 'snapshot/latest.json'

export const readStoredSnapshot = () => readJson<Snapshot>(SNAPSHOT, true)
export const writeStoredSnapshot = (snap: Snapshot) => writeJson(SNAPSHOT, snap)

/** How old a snapshot is, in minutes, from its `asOf`. */
export const ageMinutes = (snap: Snapshot, now = Date.now()) => (now - Date.parse(snap.asOf)) / 60_000
