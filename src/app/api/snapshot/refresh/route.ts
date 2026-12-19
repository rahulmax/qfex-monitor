import { revalidatePath, revalidateTag } from 'next/cache'
import { SNAPSHOT_TAG } from '@/data'

export const dynamic = 'force-dynamic'

/**
 * Called by the snapshot workflow after it uploads a new snapshot, with `Authorization: Bearer
 * $CRON_SECRET`. Every page renders again on its next visit, with the new figures. The tag drops the
 * cached copy of the snapshot; the path covers pages prerendered at deploy, which read the committed
 * file and so carry no tag.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return new Response('Unauthorized', { status: 401 })
  }
  revalidateTag(SNAPSHOT_TAG)
  revalidatePath('/', 'layout')
  return Response.json({ revalidated: SNAPSHOT_TAG })
}
