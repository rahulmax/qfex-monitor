import { readJson, writeJson } from '../blob'
import type { EventFeed } from '../types'

export { hasStore } from '../blob'

/** The event feed and the scan's memory of the last readings, as two JSON files in the Blob store (`../blob`). */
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

export const readFeed = (fresh = false) => readJson<EventFeed>(FEED, fresh)
export const writeFeed = (feed: EventFeed) => writeJson(FEED, feed)
export const readState = () => readJson<ScanState>(STATE, true)
export const writeState = (state: ScanState) => writeJson(STATE, state)
