import { NextResponse } from 'next/server'
import { fetchRecentTrades } from '@/data/sources/qfex'

/**
 * A market's last 100 trades, so its live page opens with a tape instead of an empty table. Through
 * this site because QFEX's API answers browsers only from qfex.com. Pages ask once, when they open;
 * the CDN keeps each answer 5 seconds. The ticker is only checked for shape, as for the candles.
 */
export const dynamic = 'force-dynamic'

const CACHE = 'public, s-maxage=5, stale-while-revalidate=10'
const TICKER = /^[A-Z0-9]{1,20}-[A-Z]{3}$/

export async function GET(_req: Request, { params }: { params: Promise<{ ticker: string }> }) {
  const { ticker } = await params
  const key = decodeURIComponent(ticker).toUpperCase()
  if (!TICKER.test(key)) return NextResponse.json({ error: 'Unknown market' }, { status: 404 })
  try {
    const trades = await fetchRecentTrades(key)
    return NextResponse.json({ trades }, { headers: { 'Cache-Control': CACHE } })
  } catch (err) {
    console.warn(`[trades] ${key} failed:`, (err as Error).message)
    return NextResponse.json({ error: 'QFEX did not answer' }, { status: 502 })
  }
}
