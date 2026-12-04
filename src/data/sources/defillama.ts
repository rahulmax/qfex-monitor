import { getJson } from './http'
import { utcDay } from './time'

export const OI_SLUGS = {
  qfex: 'qfex',
  xyz: 'trade[xyz]',
  ostium: 'ostium',
  lighterRh: 'lighter-robinhood-perps',
} as const

export type OiSlugKey = keyof typeof OI_SLUGS

/** Daily open interest in USD, keyed by UTC day. */
export const fetchOiHistory = async (slug: string): Promise<Map<string, number>> => {
  const res = await getJson<{ totalDataChart?: [number, number][] }>(
    `https://api.llama.fi/summary/open-interest/${encodeURIComponent(slug)}`,
  )
  const out = new Map<string, number>()
  for (const [ts, usd] of res.totalDataChart ?? []) {
    if (typeof usd === 'number' && Number.isFinite(usd)) out.set(utcDay(ts * 1000), usd)
  }
  return out
}
