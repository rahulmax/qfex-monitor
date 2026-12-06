import { revalidateTag } from 'next/cache'
import { runScan } from '@/data/events/scan'
import { EVENTS_TAG } from '@/data'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

/**
 * The hourly event scan. Called by a GitHub Actions schedule every hour and by Vercel cron once a day
 * as a backup (Hobby allows no more), both with `Authorization: Bearer $CRON_SECRET`.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return new Response('Unauthorized', { status: 401 })
  }
  try {
    const result = await runScan()
    revalidateTag(EVENTS_TAG)
    return Response.json(result)
  } catch (err) {
    console.error('[events] scan failed:', err)
    return Response.json({ error: (err as Error).message }, { status: 500 })
  }
}
