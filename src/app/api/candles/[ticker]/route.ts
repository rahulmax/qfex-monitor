import { NextResponse } from 'next/server'
import { fetchCandles } from '@/data/sources/qfex'
import { HISTORY_H } from '@/lib/live/history'

/**
 * The last few hours of a market's 1-minute candles, for its live page. QFEX's API answers browser
 * requests only from qfex.com, so the page asks here. The CDN keeps each answer for 30 seconds, so
 * QFEX sees about two requests a minute per market however many pages are open. The ticker is only
 * checked for shape: QFEX refuses symbols it does not list, and asking the snapshot would make the
 * page wait whenever the snapshot is being rebuilt.
 */
export const dynamic = 'force-dynamic'

const CACHE = 'public, s-maxage=30, stale-while-revalidate=30'
const TICKER = /^[A-Z0-9]{1,20}-[A-Z]{3}$/

export async function GET(_req: Request, { params }: { params: Promise<{ ticker: string }> }) {
  const { ticker } = await params
  const key = decodeURIComponent(ticker).toUpperCase()
  if (!TICKER.test(key)) return NextResponse.json({ error: 'Unknown market' }, { status: 404 })
  const to = Date.now()
  try {
    const rows = await fetchCandles(key, '1MIN', to - HISTORY_H * 3_600_000, to)
    const candles = rows.map((c) => ({ t: Math.floor(c.t / 1000), o: c.o, h: c.h, l: c.l, c: c.c }))
    return NextResponse.json({ candles }, { headers: { 'Cache-Control': CACHE } })
  } catch (err) {
    console.warn(`[candles] ${key} failed:`, (err as Error).message)
    return NextResponse.json({ error: 'QFEX did not answer' }, { status: 502 })
  }
}
