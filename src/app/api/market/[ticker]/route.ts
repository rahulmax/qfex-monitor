import { NextResponse } from 'next/server'
import { getMarketDetail } from '@/data'

/**
 * One market's history, position caps and calendar, for its page: funding since listing, open
 * interest, holders, the hourly premium, leverage tiers, and when funding and the reference market
 * next change. QFEX's API answers browsers only from qfex.com, so the page asks here. The CDN keeps
 * each answer five minutes. The ticker is checked for shape only; QFEX refuses symbols it does not list.
 */
export const dynamic = 'force-dynamic'

const CACHE = 'public, s-maxage=300, stale-while-revalidate=600'
const TICKER = /^[A-Z0-9]{1,20}-[A-Z]{3}$/

export async function GET(_req: Request, { params }: { params: Promise<{ ticker: string }> }) {
  const { ticker } = await params
  const key = decodeURIComponent(ticker).toUpperCase()
  if (!TICKER.test(key)) return NextResponse.json({ error: 'Unknown market' }, { status: 404 })
  try {
    const detail = await getMarketDetail(key)
    return NextResponse.json(detail, { headers: { 'Cache-Control': CACHE } })
  } catch (err) {
    const message = (err as Error).message
    console.warn(`[market] ${key} failed:`, message)
    const unlisted = message.startsWith('QFEX does not list')
    return NextResponse.json({ error: unlisted ? 'Unknown market' : 'QFEX did not answer' }, { status: unlisted ? 404 : 502 })
  }
}
