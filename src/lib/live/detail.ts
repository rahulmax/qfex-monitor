import { useEffect, useState } from 'react'
import type { MarketDetail, Span } from '@/data/types'

/** The history is cached ten minutes upstream; a page left open picks up the new days. */
const REFRESH_MS = 15 * 60_000

export type DetailState = { detail: MarketDetail | null; failed: boolean }

/**
 * One market's history, caps and calendar from /api/market, for as long as the page is open.
 * Through this site, because QFEX's API answers browsers only from qfex.com.
 */
export function useMarketDetail(ticker: string): DetailState {
  const [state, setState] = useState<DetailState>({ detail: null, failed: false })
  useEffect(() => {
    let live = true
    const load = async () => {
      try {
        const res = await fetch(`/api/market/${encodeURIComponent(ticker)}`)
        if (!res.ok) throw new Error(`market ${res.status}`)
        const detail = (await res.json()) as MarketDetail
        if (live) setState({ detail, failed: false })
      } catch (err) {
        console.warn('[market] detail failed:', (err as Error).message)
        // Keep what was shown; only a first load that fails shows as failed.
        if (live) setState((s) => (s.detail ? s : { detail: null, failed: true }))
      }
    }
    load()
    const id = setInterval(load, REFRESH_MS)
    return () => {
      live = false
      clearInterval(id)
    }
  }, [ticker])
  return state
}

/** The span `now` falls in, and the next one in a different state. Null before the spans start or after they end. */
export function spanAt<S>(spans: Span<S>[] | null, now: number): { now: Span<S>; next: Span<S> | null } | null {
  if (!spans || now === 0) return null
  const k = spans.findIndex((s) => now >= s.from && now < s.to)
  if (k < 0) return null
  return { now: spans[k], next: spans[k + 1] ?? null }
}

/** The next hour boundary inside a funding-on span: when the hour in progress settles. */
export const nextHour = (now: number) => Math.ceil((now + 1) / 3_600_000) * 3_600_000
