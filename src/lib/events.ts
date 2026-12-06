import type { EventKind, MarketEvent } from '@/data/types'

/** The filter chips on Events, and which kinds each one shows. */
export type EventFilter = 'all' | 'move' | 'oi' | 'funding' | 'market' | 'calendar' | 'record'

export const FILTER_OF: Record<EventKind, Exclude<EventFilter, 'all'>> = {
  move: 'move',
  oi: 'oi',
  funding: 'funding',
  listing: 'market',
  delisting: 'market',
  leverage: 'market',
  earnings: 'calendar',
  release: 'calendar',
  record: 'record',
}

/** One line in the feed: a single event, or moves that share an hour and a direction. */
export type EventItem = {
  key: string
  t: string
  allDay: boolean
  kind: EventKind
  events: MarketEvent[]
}

/**
 * Events as feed lines, newest first. Moves found at the same moment in the same direction are one
 * line, largest first: on a weekend the crypto-linked stocks tend to move together, and five lines
 * saying so would crowd out everything else.
 */
export function toItems(events: MarketEvent[]): EventItem[] {
  const items: EventItem[] = []
  const groups = new Map<string, EventItem>()
  for (const e of events) {
    if (e.kind === 'move' && e.change !== undefined) {
      const key = `move:${e.t}:${e.change > 0 ? 'up' : 'down'}`
      const group = groups.get(key)
      if (group) {
        group.events.push(e)
        continue
      }
      const item: EventItem = { key, t: e.t, allDay: false, kind: 'move', events: [e] }
      groups.set(key, item)
      items.push(item)
      continue
    }
    items.push({ key: e.id, t: e.t, allDay: Boolean(e.allDay), kind: e.kind, events: [e] })
  }
  for (const item of groups.values()) item.events.sort((a, b) => Math.abs(b.change ?? 0) - Math.abs(a.change ?? 0))
  // An all-day event is stamped at the start of its day, so it ends that day's list; at the same
  // stamp a timed event goes first.
  return items.sort((a, b) => b.t.localeCompare(a.t) || Number(a.allDay) - Number(b.allDay))
}

/** The page for one market. */
export const marketHref = (ticker: string) => `/live/${encodeURIComponent(ticker)}`
