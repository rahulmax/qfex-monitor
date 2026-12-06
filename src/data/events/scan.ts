import { classFor, isKeyEvent } from '../build'
import { hasReferenceMarket, holidayMarketFor, inWindows, sessionAt, weeklyHours } from '../sessions'
import { fetchUsdRates } from '../sources/fx'
import { poolSettled } from '../sources/http'
import {
  fetchCalendar,
  fetchIndexHourly,
  fetchContracts,
  fetchDailyMetrics,
  fetchFundingSchedules,
  fetchHolidays,
  fetchRefdata,
  type Holidays,
  type MarketHours,
  type RawEarnings,
  type RawEconomic,
  type RefMarket,
} from '../sources/qfex'
import { addDays, DAY_MS, HOUR_MS, utcDay } from '../sources/time'
import type { MarketEvent, Session } from '../types'
import {
  delistingEvent,
  detectFunding,
  detectLeverage,
  detectMove,
  detectOi,
  detectRecords,
  listingEvent,
  mergeEvents,
  MIN_VOL_USD,
  typicalMove,
  type MarketRef,
} from './detect'
import { readFeed, readState, writeFeed, writeState, type MarketReading } from './store'

/** Events older than this drop off the feed. */
export const KEEP_DAYS = 30
/** The feed never holds more than this many events. */
const CAP = 2_000
/** Daily metrics start here; records are measured against everything since. */
const METRICS_FROM = '2026-02-01'
/** A market's typical hourly move is worked out again after this long. */
const TYPICAL_TTL_MS = DAY_MS
/**
 * At most this many typical moves are worked out per scan (one index-history request each), busiest
 * markets first, two at a time. QFEX's CDN blocks an address that sends a few hundred requests in
 * quick succession; 15 an hour still refreshes every liquid market about once a day.
 */
const TYPICAL_PER_SCAN = 15
/** Days of hourly index closes behind a typical move. */
const TYPICAL_DAYS = 7

type Now = {
  ref: MarketRef
  reading: MarketReading
  volUsd: number
  session: Session | null
  hours: MarketHours | null
}

/**
 * Every market as it stands now: last price, open interest in dollars, funding APR while funding
 * runs (null while it is paused, so a stale rate is never compared), and the default leverage.
 */
async function readMarkets(now: number) {
  const today = utcDay(now)
  const [contracts, refdata, fx, schedules, holidays] = await Promise.all([
    fetchContracts(),
    fetchRefdata(),
    fetchUsdRates(),
    fetchFundingSchedules().catch(() => null),
    fetchHolidays(addDays(today, -7), addDays(today, 2)).catch((): Holidays | null => null),
  ])
  const byTicker = new Map(contracts.map((c) => [c.ticker, c]))
  const out = new Map<string, Now>()
  for (const r of refdata) {
    const c = byTicker.get(r.ticker)
    const cls = classFor(r)
    const rate = fx.rates[r.quote] ?? null
    const ref: MarketRef = { ticker: r.ticker, symbol: r.symbol, class: cls, quote: r.quote }
    const sch = schedules?.get(r.ticker) ?? null
    const running = schedules !== null && (sch === null || inWindows(sch, now))
    const hoursPerWeek = sch ? weeklyHours(sch) : 168
    const apr =
      running && c?.fundingRate != null && c.fundingIntervalMin
        ? c.fundingRate * (60 / c.fundingIntervalMin) * hoursPerWeek * (365 / 7) * 100
        : null
    out.set(r.ticker, {
      ref,
      reading: {
        // The index, not the last trade: in a thin hour one small trade can set the last price
        // several percent away and back.
        price: c?.index ?? c?.price ?? null,
        oiUsd: c && rate ? c.oi * rate : 0,
        apr,
        leverage: r.maxLeverage,
        status: r.status,
      },
      volUsd: c && rate ? c.vol24h * rate : 0,
      session: hasReferenceMarket(r.hours) ? sessionAt(r.hours, now, holidays, holidayMarketFor(r.hours?.tz, cls)) : null,
      hours: r.hours,
    })
  }
  return { markets: out, refdata, holidays }
}

/** Earnings of listed markets and key economic releases whose time fell in [from, to]. */
function calendarEvents(
  cal: { earnings: RawEarnings[]; economic: RawEconomic[] },
  refs: Map<string, RefMarket>,
  from: number,
  to: number,
): MarketEvent[] {
  const out: MarketEvent[] = []
  for (const e of cal.earnings) {
    const r = refs.get(e.symbol)
    if (!r || r.status !== 'ACTIVE') continue
    // Without a time the release is placed on its day, once that day has started.
    const t = e.atIso ? Date.parse(e.atIso) : Date.parse(`${e.date}T00:00:00Z`)
    if (!(t >= from && t <= to)) continue
    out.push({
      id: `earnings:${r.ticker}:${e.date}`,
      t: new Date(t).toISOString(),
      ...(e.atIso ? {} : { allDay: true }),
      kind: 'earnings',
      ticker: r.ticker,
      symbol: r.symbol,
      class: classFor(r),
      quote: r.quote,
      title: e.title.replace(/ earnings (upcoming|reported)/, ' earnings'),
    })
  }
  for (const e of cal.economic) {
    if (!isKeyEvent(e) || !e.atIso) continue
    const t = Date.parse(e.atIso)
    if (!(t >= from && t <= to)) continue
    out.push({
      id: `release:${e.name}:${e.date}`,
      t: new Date(t).toISOString(),
      kind: 'release',
      ticker: null,
      symbol: null,
      class: null,
      title: e.name,
      country: e.country,
    })
  }
  return out
}

/** Calendar events from `days` back to now, and volume and open interest records since `recordDays` back. */
async function contextEvents(now: number, refs: Map<string, RefMarket>, days: number, recordDays: number) {
  const today = utcDay(now)
  const [cal, daily] = await Promise.all([
    fetchCalendar(addDays(today, -days), today).catch((err) => {
      console.warn('[events] calendar failed:', (err as Error).message)
      return null
    }),
    // Complete UTC days only: the range stops before today.
    fetchDailyMetrics(METRICS_FROM, today).catch((err) => {
      console.warn('[events] daily metrics failed:', (err as Error).message)
      return null
    }),
  ])
  return [
    ...(cal ? calendarEvents(cal, refs, now - days * DAY_MS, now) : []),
    ...(daily ? detectRecords(daily.filter((d) => d.d < today), addDays(today, -recordDays)) : []),
  ]
}

export type ScanResult = {
  at: string
  /** Whether a previous reading close enough in time was there to compare with. */
  compared: boolean
  added: number
  total: number
}

/**
 * One scan: read every market, compare with the previous scan's readings, add what changed and what
 * the calendar says has happened, and save both the feed and the new readings.
 */
export async function runScan(now = Date.now(), seed?: Map<string, number | null>): Promise<ScanResult> {
  const [{ markets, refdata }, prev, feed] = await Promise.all([readMarkets(now), readState(), readFeed(true)])
  // The readings are saved with every feed, so readings without a feed mean the read failed. Writing
  // now would replace 30 days of events with this hour's.
  if (prev && !feed) throw new Error('events: the feed is missing but the last readings exist; not overwriting')
  const refs = new Map(refdata.map((r) => [r.ticker, r]))
  const found: MarketEvent[] = []

  // Typical moves carry over from the last scan (or the backfill), and the stalest few are refreshed.
  for (const [ticker, m] of markets) {
    if (seed?.has(ticker)) Object.assign(m.reading, { typical: seed.get(ticker) ?? null, typicalAt: now })
    else if (prev?.markets[ticker]?.typicalAt) Object.assign(m.reading, { typical: prev.markets[ticker].typical ?? null, typicalAt: prev.markets[ticker].typicalAt })
  }
  const stale = [...markets.values()]
    .filter((m) => m.reading.status === 'ACTIVE' && m.volUsd >= MIN_VOL_USD && now - (m.reading.typicalAt ?? 0) > TYPICAL_TTL_MS)
    .sort((a, b) => b.volUsd - a.volUsd)
    .slice(0, TYPICAL_PER_SCAN)
  const fresh = await poolSettled(stale, 2, (m) => fetchIndexHourly(m.ref.ticker, now - TYPICAL_DAYS * DAY_MS, now))
  stale.forEach((m, i) => {
    const cs = fresh[i]
    if (cs) Object.assign(m.reading, { typical: typicalMove(cs.map((c) => c.c)), typicalAt: now })
  })

  if (prev) {
    for (const [ticker, m] of markets) {
      const was = prev.markets[ticker]
      const cur = m.reading
      if (!was) {
        if (cur.status === 'ACTIVE') found.push(listingEvent(m.ref, now))
        continue
      }
      if (was.status !== 'ACTIVE' && cur.status === 'ACTIVE') found.push(listingEvent(m.ref, now))
      if (was.status !== 'DELISTED' && cur.status === 'DELISTED') found.push(delistingEvent(m.ref, now))
      if (cur.status !== 'ACTIVE') continue
      const events = [
        detectMove(m.ref, { t: prev.at, price: was.price }, { t: now, price: cur.price }, m.volUsd, m.session, cur.typical ?? null),
        detectOi(m.ref, { t: prev.at, oiUsd: was.oiUsd }, { t: now, oiUsd: cur.oiUsd }, m.session),
        detectFunding(m.ref, now, was.apr, cur.apr),
        detectLeverage(m.ref, now, was.leverage, cur.leverage),
      ]
      for (const e of events) if (e) found.push(e)
    }
  }
  found.push(...(await contextEvents(now, refs, 2, 3)))

  const before = new Set((feed?.events ?? []).map((e) => e.id))
  const events = mergeEvents(feed?.events ?? [], found, now - KEEP_DAYS * DAY_MS, CAP)
  await writeFeed({ updatedAt: new Date(now).toISOString(), events })
  await writeState({ at: now, markets: Object.fromEntries([...markets].map(([k, m]) => [k, m.reading])) })
  return {
    at: new Date(now).toISOString(),
    compared: Boolean(prev && now - prev.at <= 180 * 60_000),
    added: events.filter((e) => !before.has(e.id)).length,
    total: events.length,
  }
}

/**
 * Fills the feed for the days before the scan existed: index moves hour by hour for active,
 * liquid markets over `days`, the calendar over the same days, records and listings over KEEP_DAYS.
 * Open interest, funding and leverage events need two readings an hour apart, so they start with
 * the scan. `firstTraded` gives each market's first day with volume, from the snapshot.
 */
export async function runBackfill(
  firstTraded: Map<string, string>,
  days = TYPICAL_DAYS,
  now = Date.now(),
): Promise<ScanResult & { typical: Map<string, number | null> }> {
  const { markets, refdata, holidays } = await readMarkets(now)
  const refs = new Map(refdata.map((r) => [r.ticker, r]))
  const found: MarketEvent[] = []
  const since = addDays(utcDay(now), -KEEP_DAYS)

  for (const [ticker, m] of markets) {
    const first = firstTraded.get(ticker)
    if (m.reading.status === 'ACTIVE' && first && first >= since) found.push(listingEvent(m.ref, Date.parse(`${first}T00:00:00Z`), true))
  }

  const liquid = [...markets.values()].filter((m) => m.reading.status === 'ACTIVE' && m.volUsd >= MIN_VOL_USD)
  const from = now - days * DAY_MS
  // Two at a time: a faster backfill got this address blocked by QFEX's CDN for a while.
  const series = await poolSettled(liquid, 2, (m) => fetchIndexHourly(m.ref.ticker, from, now))
  let failed = 0
  const typical = new Map<string, number | null>()
  series.forEach((cs, i) => {
    if (!cs) return void (failed += 1)
    // Hours with no reading are skipped by the series, so consecutive points can be further apart;
    // detectMove leaves out pairs more than three hours apart.
    const m = liquid[i]
    const usual = typicalMove(cs.map((c) => c.c))
    typical.set(m.ref.ticker, usual)
    for (let j = 1; j < cs.length; j++) {
      // An hour's close is read an hour after it starts; that is when its move is complete.
      const at = cs[j].t + HOUR_MS
      if (at > now) continue
      const session = hasReferenceMarket(m.hours) ? sessionAt(m.hours, at, holidays, holidayMarketFor(m.hours?.tz, m.ref.class)) : null
      const e = detectMove(m.ref, { t: cs[j - 1].t + HOUR_MS, price: cs[j - 1].c }, { t: at, price: cs[j].c }, m.volUsd, session, usual)
      if (e) found.push(e)
    }
  })
  if (failed) console.warn(`[events] backfill: index history failed for ${failed} of ${liquid.length} markets`)

  found.push(...(await contextEvents(now, refs, days, KEEP_DAYS)))
  const feed = await readFeed(true)
  const before = new Set((feed?.events ?? []).map((e) => e.id))
  const events = mergeEvents(feed?.events ?? [], found, now - KEEP_DAYS * DAY_MS, CAP)
  await writeFeed({ updatedAt: feed?.updatedAt ?? new Date(now).toISOString(), events })
  return { at: new Date(now).toISOString(), compared: false, added: events.filter((e) => !before.has(e.id)).length, total: events.length, typical }
}
