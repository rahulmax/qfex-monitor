import { getJson } from './http'

type Listing = {
  ticker: string
  name: string
  volume_24h: string
  open_interest: { long_open_interest: string; short_open_interest: string }
}

// Listings that are not companies or ETFs by name but are not crypto either.
const NON_CRYPTO_TICKERS = new Set([
  'XAU', 'XAG', 'XPT', 'XPD', 'COPPER', 'NATGAS', 'CL', 'BZ', 'TBT', 'SQQQ', 'CRCL', 'OPENAI', 'PAXG', 'XAUT',
])

const COMPANY_NAME =
  /(\bInc\b|Inc\.|\bCorp|Corporation|\bLtd|Limited|\bplc\b|Holdings|\bCo\.|\bCompany\b|\bETF\b|\bTrust,|N\.V\.|A\/S|S\.p\.A\.|\bPBC\b|Oyj|Incorporated|Swap on|Class A)/i

// Names that match the pattern above but track a crypto asset.
const CRYPTO_NAME = /zcash|bitcoin|ethereum|solana|crypto|grayscale/i

/** Non-crypto by name: companies, ETFs, index swaps and a short list of commodities. */
export const isNonCrypto = (l: Pick<Listing, 'ticker' | 'name'>): boolean => {
  if (CRYPTO_NAME.test(l.name)) return false
  return NON_CRYPTO_TICKERS.has(l.ticker) || COMPANY_NAME.test(l.name)
}

export type VariationalRwa = { oi: number; vol24h: number; listings: number }

/**
 * One-sided OI per listing is the average of the long and short sides: Variational's two sides
 * are not matched, so the larger side would overstate and the smaller would understate.
 * The API reports both sides in US dollars.
 */
export const fetchVariationalRwa = async (): Promise<VariationalRwa> => {
  const res = await getJson<{ listings: Listing[] }>(
    'https://omni-client-api.prod.ap-northeast-1.variational.io/metadata/stats',
  )
  let oi = 0
  let vol24h = 0
  let listings = 0
  for (const l of res.listings) {
    if (!isNonCrypto(l)) continue
    const long = Number(l.open_interest?.long_open_interest) || 0
    const short = Number(l.open_interest?.short_open_interest) || 0
    oi += (long + short) / 2
    vol24h += Number(l.volume_24h) || 0
    listings += 1
  }
  return { oi, vol24h, listings }
}
