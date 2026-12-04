type FetchOpts = {
  method?: 'GET' | 'POST'
  body?: unknown
  timeoutMs?: number
  retries?: number
  /** First wait between attempts, doubled each time. */
  backoffMs?: number
  headers?: Record<string, string>
}

export const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

const request = async (url: string, opts: FetchOpts = {}): Promise<Response> => {
  const { method = 'GET', body, timeoutMs = 20000, retries = 2, backoffMs = 400, headers = {} } = opts
  let lastError: unknown
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), timeoutMs)
    try {
      const res = await fetch(url, {
        method,
        headers: {
          accept: 'application/json, text/csv',
          ...(body ? { 'content-type': 'application/json' } : {}),
          ...headers,
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: ctrl.signal,
        cache: 'no-store',
      })
      if (res.ok) return res
      // 4xx other than 429 will not get better on retry
      if (res.status !== 429 && res.status < 500) {
        throw new HttpError(`${res.status} ${url}`, res.status)
      }
      lastError = new HttpError(`${res.status} ${url}`, res.status)
    } catch (err) {
      if (err instanceof HttpError && err.status !== 429 && err.status < 500) throw err
      lastError = err
    } finally {
      clearTimeout(timer)
    }
    if (attempt < retries) await sleep(backoffMs * 2 ** attempt)
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError))
}

export class HttpError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export const getJson = async <T>(url: string, opts?: FetchOpts): Promise<T> =>
  (await request(url, opts)).json() as Promise<T>

export const getText = async (url: string, opts?: FetchOpts): Promise<string> =>
  (await request(url, opts)).text()

/** Run `fn` over `items` with at most `limit` in flight. Results keep input order. */
export const pool = async <T, R>(
  items: T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> => {
  const out = new Array<R>(items.length)
  let next = 0
  const worker = async () => {
    while (next < items.length) {
      const i = next
      next += 1
      out[i] = await fn(items[i], i)
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
  return out
}

/** Like pool, but a failing item becomes null instead of rejecting. */
export const poolSettled = <T, R>(
  items: T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<(R | null)[]> =>
  pool(items, limit, async (item, i) => {
    try {
      return await fn(item, i)
    } catch {
      return null
    }
  })
