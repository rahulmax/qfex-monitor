import { get, put } from '@vercel/blob'

/**
 * JSON files in the project's private Vercel Blob store (`qfex-monitor-events`): the event feed, the
 * scan's memory, and the snapshot that GitHub Actions builds. Private because only the server and the
 * workflows read them, and a private read can skip the CDN and see a write at once. Reads and writes
 * need BLOB_READ_WRITE_TOKEN.
 */
export const hasStore = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN)

/**
 * The file's contents, or null when it does not exist yet. `fresh` reads from storage and skips the
 * CDN, which can serve an overwritten file for up to a minute after the write.
 */
export async function readJson<T>(pathname: string, fresh: boolean): Promise<T | null> {
  const res = await get(pathname, { access: 'private', useCache: !fresh })
  if (!res || res.statusCode !== 200) return null
  return (await new Response(res.stream).json()) as T
}

export async function writeJson(pathname: string, body: unknown) {
  await put(pathname, JSON.stringify(body), {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json',
    cacheControlMaxAge: 60,
  })
}
