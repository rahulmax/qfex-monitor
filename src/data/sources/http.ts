import { buildSignal } from '../scope'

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

const parseRetryAfter = (res: Response): number | null => {
  const raw = res.headers.get('retry-after')
  const secs = raw === null ? NaN : Number(raw)
  return Number.isFinite(secs) && secs >= 0 ? Math.min(secs * 1000, 15_000) : null
}

/**
 * One request, with retries. The timeout stays armed until the body is read, so a server that sends
 * headers and then stalls cannot hang the caller. Retries back off with jitter and honour Retry-After.
 * The build's abort signal cancels the attempt and stops further retries.
 */
const request = async <T>(url: string, read: (res: Response) => Promise<T>, opts: FetchOpts = {}): Promise<T> => {
  const { method = 'GET', body, timeoutMs = 20000, retries = 2, backoffMs = 400, headers = {} } = opts
  const outer = buildSignal()
  let lastError: unknown
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    if (outer?.aborted) throw new Error('build aborted')
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), timeoutMs)
    const onOuter = () => ctrl.abort()
    outer?.addEventListener('abort', onOuter, { once: true })
    let wait: number | null = null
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
      if (res.ok) return await read(res)
      // 4xx other than 429 will not get better on retry
      if (res.status !== 429 && res.status < 500) {
        throw new HttpError(`${res.status} ${url}`, res.status)
      }
      wait = parseRetryAfter(res)
      lastError = new HttpError(`${res.status} ${url}`, res.status)
    } catch (err) {
      if (err instanceof HttpError && err.status !== 429 && err.status < 500) throw err
      lastError = err
    } finally {
      clearTimeout(timer)
      outer?.removeEventListener('abort', onOuter)
    }
    if (attempt < retries) {
      const base = wait ?? backoffMs * 2 ** attempt
      await sleep(base * (0.75 + Math.random() * 0.5))
    }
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
  request(url, (res) => res.json() as Promise<T>, opts)

export const getText = async (url: string, opts?: FetchOpts): Promise<string> => request(url, (res) => res.text(), opts)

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
