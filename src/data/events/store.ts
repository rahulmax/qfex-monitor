import { get, put } from '@vercel/blob'
import type { EventFeed } from '../types'

/**
 * The event feed and the scan's memory of the last readings, as two JSON files in the project's
 * private Vercel Blob store (`qfex-monitor-events`). Private because only the server reads them, and a
 * private read can skip the CDN and see a write at once. Reads and writes need BLOB_READ_WRITE_TOKEN.
 */

const FEED = 'events/feed.json'
const STATE = 'events/state.json'

/** One market as the last scan saw it. `price` is the index price in the quote currency; open interest in US dollars. */
export type MarketReading = {
  price: number | null
  oiUsd: number
  apr: number | null
  leverage: number | null
  status: string
  /** Median absolute hourly index change over the last week, percent. */
  typical?: number | null
  /** When `typical` was worked out, ms. */
  typicalAt?: number
}

export type ScanState = {
  /** When the readings were taken, ms. */
  at: number
  markets: Record<string, MarketReading>
}

export const hasStore = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN)

/**
 * The file's contents, or null when it does not exist yet. `fresh` reads from storage and skips the
 * CDN, which can serve an overwritten file for up to a minute after the write.
 */
async function read<T>(pathname: string, fresh: boolean): Promise<T | null> {
  const res = await get(pathname, { access: 'private', useCache: !fresh })
  if (!res || res.statusCode !== 200) return null
  return (await new Response(res.stream).json()) as T
}

async function write(pathname: string, body: unknown) {
  await put(pathname, JSON.stringify(body), {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json',
    cacheControlMaxAge: 60,
  })
}

export const readFeed = (fresh = false) => read<EventFeed>(FEED, fresh)
export const writeFeed = (feed: EventFeed) => write(FEED, feed)
export const readState = () => read<ScanState>(STATE, true)
export const writeState = (state: ScanState) => write(STATE, state)
