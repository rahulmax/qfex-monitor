import { unstable_cache } from 'next/cache'

/**
 * Cache for the slow, slow-changing parts of a build (history that is complete up to yesterday).
 *
 * Inside the Next runtime this is `unstable_cache`, so every instance shares it. Outside it (the
 * snapshot script) it is an in-process map, so a second build in the same process runs warm.
 * A function that throws is never cached, in either case, and the error reaches the caller.
 */
const memory = new Map<string, { at: number; value: unknown }>()

const inMemory = async <T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> => {
  const hit = memory.get(key)
  if (hit && Date.now() - hit.at < ttlMs) return hit.value as T
  const value = await fn()
  memory.set(key, { at: Date.now(), value })
  return value
}

export const cachedSection = async <T>(keyParts: string[], revalidateSec: number, fn: () => Promise<T>): Promise<T> => {
  if (process.env.SNAPSHOT_NO_NEXT_CACHE) return inMemory(keyParts.join('|'), revalidateSec * 1000, fn)
  let started = false
  try {
    return await unstable_cache(
      async () => {
        started = true
        return fn()
      },
      keyParts,
      { revalidate: revalidateSec },
    )()
  } catch (err) {
    // The work itself failed: report it. The cache layer failed (no Next runtime): do the work directly.
    if (started) throw err
    return inMemory(keyParts.join('|'), revalidateSec * 1000, fn)
  }
}

/** History through yesterday does not change within a UTC day, so the day is part of the key. */
export const SIX_HOURS = 6 * 3600
