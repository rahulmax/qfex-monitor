import type { AssetClass, MarketEvent, Session } from '../types'

/**
 * The rules that turn two readings of a market into an event. Pure functions, shared by the hourly
 * scan (which compares this scan with the last one) and the backfill (which compares hourly index closes).
 */

/** Smallest price move worth an event, percent, by class. Indices and currencies move less. */
export const MOVE_PCT: Record<AssetClass, number> = { us: 3, world: 3, commodity: 2, index: 1.5, fx: 0.75 }
/**
 * A move also has to be this many times the market's typical hourly move (median absolute hourly
 * change), scaled to the time it took, so a 3x leveraged fund does not fire on an ordinary hour.
 */
export const TYPICAL_MULT = 5
/** Markets with less 24h volume than this, in US dollars, are too thin for a move to mean much. */
export const MIN_VOL_USD = 25_000
/** Open interest has to change by this fraction, and by at least MIN_OI_DELTA_USD. */
export const OI_FRACTION = 0.25
export const MIN_OI_DELTA_USD = 250_000
/** Funding, annualised, that counts as extreme, percent either way. */
export const FUNDING_EXTREME = 50
/** Readings further apart than this are not compared: the scan missed too much in between. */
export const MAX_GAP_MIN = 180
/** Readings closer than this are not compared: a rerun a minute later would find nothing real. */
export const MIN_GAP_MIN = 20

export type MarketRef = { ticker: string; symbol: string; class: AssetClass; quote: string }

const hourId = (ms: number) => new Date(ms).toISOString().slice(0, 13)
const round = (n: number, dp: number) => Math.round(n * 10 ** dp) / 10 ** dp

const base = (m: MarketRef) => ({ ticker: m.ticker, symbol: m.symbol, class: m.class, quote: m.quote })

export function detectMove(
  m: MarketRef,
  before: { t: number; price: number | null },
  after: { t: number; price: number | null },
  volUsd: number,
  session: Session | null,
  /** Median absolute hourly change, percent, or null when unknown. */
  typical: number | null,
): MarketEvent | null {
  const minutes = (after.t - before.t) / 60_000
  if (minutes < MIN_GAP_MIN || minutes > MAX_GAP_MIN) return null
  if (!(before.price && before.price > 0) || !(after.price && after.price > 0) || volUsd < MIN_VOL_USD) return null
  const change = ((after.price - before.price) / before.price) * 100
  if (Math.abs(change) < moveThreshold(m.class, typical, minutes)) return null
  return {
    id: `move:${m.ticker}:${hourId(after.t)}`,
    t: new Date(after.t).toISOString(),
    kind: 'move',
    ...base(m),
    session,
    change: round(change, 2),
    minutes: Math.round(minutes),
    price: after.price,
  }
}

/** The smallest move that counts, percent: the class floor, or a multiple of the market's typical move over that time. */
export function moveThreshold(cls: AssetClass, typical: number | null, minutes: number): number {
  return Math.max(MOVE_PCT[cls], typical ? TYPICAL_MULT * typical * Math.sqrt(minutes / 60) : 0)
}

/** Median absolute change between consecutive closes, percent. Null with fewer than 24 changes. */
export function typicalMove(closes: number[]): number | null {
  const moves: number[] = []
  for (let i = 1; i < closes.length; i++) if (closes[i - 1] > 0 && closes[i] > 0) moves.push(Math.abs(closes[i] / closes[i - 1] - 1) * 100)
  if (moves.length < 24) return null
  moves.sort((a, b) => a - b)
  return moves[moves.length >> 1]
}

/** Open interest in US dollars, one side. */
export function detectOi(
  m: MarketRef,
  before: { t: number; oiUsd: number },
  after: { t: number; oiUsd: number },
  session: Session | null,
): MarketEvent | null {
  const minutes = (after.t - before.t) / 60_000
  if (minutes < MIN_GAP_MIN || minutes > MAX_GAP_MIN || !(before.oiUsd > 0)) return null
  const delta = after.oiUsd - before.oiUsd
  if (Math.abs(delta) < MIN_OI_DELTA_USD || Math.abs(delta) / before.oiUsd < OI_FRACTION) return null
  return {
    id: `oi:${m.ticker}:${hourId(after.t)}`,
    t: new Date(after.t).toISOString(),
    kind: 'oi',
    ...base(m),
    session,
    change: round((delta / before.oiUsd) * 100, 1),
    minutes: Math.round(minutes),
    usd: Math.round(after.oiUsd),
  }
}

/** An event when annualised funding goes past ±FUNDING_EXTREME, not while it stays there. */
export function detectFunding(m: MarketRef, t: number, beforeApr: number | null, afterApr: number | null): MarketEvent | null {
  if (afterApr === null || Math.abs(afterApr) < FUNDING_EXTREME) return null
  if (beforeApr !== null && Math.abs(beforeApr) >= FUNDING_EXTREME && Math.sign(beforeApr) === Math.sign(afterApr)) return null
  return {
    id: `funding:${m.ticker}:${hourId(t)}`,
    t: new Date(t).toISOString(),
    kind: 'funding',
    ...base(m),
    from: beforeApr === null ? null : round(beforeApr, 1),
    to: round(afterApr, 1),
  }
}

export function detectLeverage(m: MarketRef, t: number, before: number | null, after: number | null): MarketEvent | null {
  if (before === null || after === null || before === after) return null
  return { id: `leverage:${m.ticker}:${hourId(t)}`, t: new Date(t).toISOString(), kind: 'leverage', ...base(m), from: before, to: after }
}

export function listingEvent(m: MarketRef, t: number, allDay = false): MarketEvent {
  return {
    id: `listing:${m.ticker}`,
    t: new Date(allDay ? Math.floor(t / 86_400_000) * 86_400_000 : t).toISOString(),
    ...(allDay ? { allDay } : {}),
    kind: 'listing',
    ...base(m),
  }
}

export function delistingEvent(m: MarketRef, t: number): MarketEvent {
  return { id: `delisting:${m.ticker}`, t: new Date(t).toISOString(), kind: 'delisting', ...base(m) }
}

/**
 * Days that set a new high for total volume or open interest. `days` is oldest first and complete
 * days only. Only records on or after `since` ('YYYY-MM-DD') are returned.
 */
export function detectRecords(days: { d: string; vol: number; oi: number }[], since: string): MarketEvent[] {
  const out: MarketEvent[] = []
  let topVol = 0
  let topOi = 0
  for (const day of days) {
    const t = `${day.d}T00:00:00.000Z`
    if (day.vol > topVol) {
      if (topVol > 0 && day.d >= since) {
        out.push({ id: `record:volume:${day.d}`, t, allDay: true, kind: 'record', record: 'volume', ticker: null, symbol: null, class: null, usd: Math.round(day.vol), from: Math.round(topVol) })
      }
      topVol = day.vol
    }
    if (day.oi > topOi) {
      if (topOi > 0 && day.d >= since) {
        out.push({ id: `record:oi:${day.d}`, t, allDay: true, kind: 'record', record: 'oi', ticker: null, symbol: null, class: null, usd: Math.round(day.oi), from: Math.round(topOi) })
      }
      topOi = day.oi
    }
  }
  return out
}

/** A move followed within this long by one at least WHIPSAW_FRACTION as big the other way is noise. */
export const WHIPSAW_MS = 2 * 3_600_000
export const WHIPSAW_FRACTION = 0.5

/**
 * Removes moves that reversed: in a thin book the price can jump and come back within the hour, and
 * neither half is news. Both moves of such a pair go. Other events pass through untouched.
 */
export function dropWhipsaws(events: MarketEvent[]): MarketEvent[] {
  const byMarket = new Map<string, MarketEvent[]>()
  for (const e of events) {
    if (e.kind !== 'move' || !e.ticker || e.change === undefined) continue
    const list = byMarket.get(e.ticker) ?? []
    list.push(e)
    byMarket.set(e.ticker, list)
  }
  const drop = new Set<string>()
  for (const list of byMarket.values()) {
    list.sort((a, b) => a.t.localeCompare(b.t))
    for (let i = 1; i < list.length; i++) {
      const a = list[i - 1]
      const b = list[i]
      if (drop.has(a.id)) continue
      const opposite = Math.sign(a.change!) !== Math.sign(b.change!)
      if (opposite && Date.parse(b.t) - Date.parse(a.t) <= WHIPSAW_MS && Math.abs(b.change!) >= WHIPSAW_FRACTION * Math.abs(a.change!)) {
        drop.add(a.id)
        drop.add(b.id)
      }
    }
  }
  return drop.size ? events.filter((e) => !drop.has(e.id)) : events
}

/**
 * Newest first, one per id (the later reading of an event wins), whipsaws removed, nothing older than
 * `keepFrom` (ms), at most `cap`.
 */
export function mergeEvents(existing: MarketEvent[], added: MarketEvent[], keepFrom: number, cap: number): MarketEvent[] {
  const byId = new Map<string, MarketEvent>()
  for (const e of existing) byId.set(e.id, e)
  for (const e of added) byId.set(e.id, e)
  return dropWhipsaws([...byId.values()])
    .filter((e) => Date.parse(e.t) >= keepFrom)
    .sort((a, b) => b.t.localeCompare(a.t) || a.id.localeCompare(b.id))
    .slice(0, cap)
}
